const express = require("express");
const sqlite3 = require("sqlite3").verbose();
const cors = require("cors");

const app = express();

app.use(express.json());
app.use(cors());

const PORT = 3001;

const db = new sqlite3.Database("./database.db", (err) => {
  if (err) console.error(err.message);
  else console.log("Conectado ao banco de dados SQLite.");
});

db.exec("PRAGMA foreign_keys = ON;");

function generateTransactionId(type) {
  const date = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const prefix =
    {
      DEPOSIT: "DEP",
      WITHDRAWAL: "WDR",
      PIX_SENT: "PIX",
      PIX_RECEIVED: "PIX",
    }[type] || "TRX";
  const random = Math.random().toString(36).substring(2, 7).toUpperCase();
  return `${prefix}${date}-${random}`;
}

// Criação das Tabelas
db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      cpf TEXT UNIQUE,
      phone TEXT UNIQUE,
      birthdate TEXT NOT NULL 
    )
  `);
  db.run(`
    CREATE TABLE IF NOT EXISTS accounts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER UNIQUE NOT NULL,
      balance REAL NOT NULL DEFAULT 0.0,
      FOREIGN KEY (user_id) REFERENCES users (id)
    )
  `);
  db.run(`
    CREATE TABLE IF NOT EXISTS transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      transaction_id_text TEXT NOT NULL, 
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
      user_id INTEGER NOT NULL,
      type TEXT NOT NULL,
      amount REAL NOT NULL,
      sender_name TEXT,
      recipient_name TEXT,
      FOREIGN KEY (user_id) REFERENCES users (id)
    )
  `);
  console.log("Tabelas 'users', 'accounts', e 'transactions' prontas.");
});

// --- Endpoints de Autenticação ---
app.post("/api/login", (req, res) => {
  const { cpfOrPhone, birthDate } = req.body;
  const cleanIdentifier = cpfOrPhone.replace(/\D/g, "");

  const sql = `
    SELECT u.id, u.name, u.cpf, u.phone, a.balance 
    FROM users u
    JOIN accounts a ON u.id = a.user_id
    WHERE (u.cpf = ? OR u.phone = ?) AND u.birthdate = ?
  `;

  db.get(sql, [cleanIdentifier, cleanIdentifier, birthDate], (err, user) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!user) {
      const checkUserSql = "SELECT * FROM users WHERE cpf = ? OR phone = ?";
      db.get(
        checkUserSql,
        [cleanIdentifier, cleanIdentifier],
        (err, exists) => {
          if (exists)
            return res
              .status(401)
              .json({ message: "Data de nascimento incorreta." });
          else
            return res.status(404).json({ message: "Usuário não encontrado." });
        }
      );
    } else {
      res.status(200).json({ message: "Login bem-sucedido!", user: user });
    }
  });
});

app.post("/api/register", (req, res) => {
  const { name, cpfOrPhone, birthDate } = req.body;
  const cpfLimpo = cpfOrPhone.replace(/\D/g, "");
  const isCpf = cpfLimpo.length === 11;
  const cpf = isCpf ? cpfLimpo : null;
  const phone = !isCpf ? cpfLimpo : null;

  db.serialize(() => {
    db.run("BEGIN TRANSACTION");
    const sqlUser =
      "INSERT INTO users (name, cpf, phone, birthdate) VALUES (?, ?, ?, ?)";
    db.run(sqlUser, [name, cpf, phone, birthDate], function (err) {
      if (err) {
        db.run("ROLLBACK");
        const msg = err.message.includes("UNIQUE")
          ? "CPF ou Telefone já cadastrado."
          : "Erro ao criar usuário.";
        return res.status(409).json({ message: msg });
      }
      const userId = this.lastID;
      const sqlAccount =
        "INSERT INTO accounts (user_id, balance) VALUES (?, ?)";
      db.run(sqlAccount, [userId, 0.0], (err) => {
        if (err) {
          db.run("ROLLBACK");
          return res
            .status(500)
            .json({ message: "Erro ao criar conta bancária." });
        }
        db.run("COMMIT");
        res.status(201).json({
          message: "Usuário cadastrado com sucesso!",
          user: { id: userId, name, cpf, phone, balance: 0.0 },
        });
      });
    });
  });
});

// --- Endpoints Financeiros ---
app.post("/api/deposit", (req, res) => {
  const { userId, amount } = req.body;
  if (!userId || !amount || amount <= 0) {
    return res.status(400).json({ message: "Dados inválidos." });
  }
  const trxId = generateTransactionId("DEPOSIT");
  db.serialize(() => {
    db.run("BEGIN TRANSACTION");
    db.run("UPDATE accounts SET balance = balance + ? WHERE user_id = ?", [
      amount,
      userId,
    ]);
    db.run(
      `INSERT INTO transactions (transaction_id_text, user_id, type, amount) VALUES (?, ?, 'DEPOSIT', ?)`,
      [trxId, userId, amount]
    );
    db.get(
      "SELECT balance FROM accounts WHERE user_id = ?",
      [userId],
      (err, row) => {
        if (err) {
          db.run("ROLLBACK");
          return res.status(500).json({ message: "Erro ao buscar saldo." });
        }
        db.run("COMMIT");
        res.status(200).json({
          message: "Depósito realizado com sucesso!",
          newBalance: row.balance,
          transactionId: trxId,
        });
      }
    );
  });
});

app.post("/api/withdraw", async (req, res) => {
  const { userId, amount } = req.body;
  if (!userId || !amount || amount <= 0) {
    return res.status(400).json({ message: "Dados inválidos." });
  }
  try {
    const row = await new Promise((resolve, reject) => {
      db.get(
        "SELECT balance FROM accounts WHERE user_id = ?",
        [userId],
        (err, row) => (err ? reject(err) : resolve(row))
      );
    });
    if (!row || row.balance < amount) {
      return res.status(400).json({ message: "Saldo insuficiente." });
    }
    const trxId = generateTransactionId("WITHDRAWAL");
    db.serialize(() => {
      db.run("BEGIN TRANSACTION");
      db.run("UPDATE accounts SET balance = balance - ? WHERE user_id = ?", [
        amount,
        userId,
      ]);
      db.run(
        `INSERT INTO transactions (transaction_id_text, user_id, type, amount) VALUES (?, ?, 'WITHDRAWAL', ?)`,
        [trxId, userId, amount]
      );
      db.run("COMMIT");
      res.status(200).json({
        message: "Saque realizado com sucesso!",
        newBalance: row.balance - amount,
        transactionId: trxId,
      });
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

app.post("/api/pix", async (req, res) => {
  const { senderUserId, recipientIdentifier, amount } = req.body;
  const cleanRecipientId = recipientIdentifier.replace(/\D/g, "");
  if (!senderUserId || !cleanRecipientId || !amount || amount <= 0) {
    return res.status(400).json({ message: "Dados da transação inválidos." });
  }
  try {
    // 1. Pega os dados do Remetente (quem envia)
    const sender = await new Promise((resolve, reject) => {
      const sql =
        "SELECT u.id, u.name, a.balance FROM users u JOIN accounts a ON u.id = a.user_id WHERE u.id = ?";
      db.get(sql, [senderUserId], (err, row) =>
        err ? reject(err) : resolve(row)
      );
    });
    if (!sender)
      return res
        .status(404)
        .json({ message: "Usuário remetente não encontrado." });
    if (sender.balance < amount)
      return res.status(400).json({ message: "Saldo insuficiente." });

    // 2. Pega os dados do Destinatário (quem recebe)
    const recipient = await new Promise((resolve, reject) => {
      const sql =
        "SELECT u.id, u.name FROM users u WHERE u.cpf = ? OR u.phone = ?";
      db.get(sql, [cleanRecipientId, cleanRecipientId], (err, row) =>
        err ? reject(err) : resolve(row)
      );
    });
    if (!recipient)
      return res
        .status(404)
        .json({ message: "Destinatário (CPF/Telefone) não encontrado." });
    if (recipient.id === senderUserId)
      return res
        .status(400)
        .json({ message: "Você não pode enviar um PIX para si mesmo." });

    // 3. Se ambos existem e o saldo é OK, executa a transação
    const trxId = generateTransactionId("PIX_SENT");
    db.serialize(() => {
      db.run("BEGIN TRANSACTION", (err) => {
        if (err) return res.status(500).json({ message: err.message });
      });
      db.run("UPDATE accounts SET balance = balance - ? WHERE user_id = ?", [
        amount,
        sender.id,
      ]);
      db.run("UPDATE accounts SET balance = balance + ? WHERE user_id = ?", [
        amount,
        recipient.id,
      ]);
      db.run(
        `INSERT INTO transactions (transaction_id_text, user_id, type, amount, recipient_name) VALUES (?, ?, 'PIX_SENT', ?, ?)`,
        [trxId, sender.id, amount, recipient.name]
      );
      db.run(
        `INSERT INTO transactions (transaction_id_text, user_id, type, amount, sender_name) VALUES (?, ?, 'PIX_RECEIVED', ?, ?)`,
        [trxId, recipient.id, amount, sender.name]
      );
      db.run("COMMIT", (err) => {
        if (err) {
          db.run("ROLLBACK");
          return res.status(500).json({ message: err.message });
        }
        res.status(200).json({
          message: `PIX de R$ ${amount.toLocaleString("pt-BR", {
            style: "currency",
            currency: "BRL",
          })} enviado para ${recipient.name} com sucesso!`,
          newBalance: sender.balance - amount,
          transactionId: trxId,
        });
      });
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// --- Endpoint de Extrato ---
app.get("/api/transactions/:userId", (req, res) => {
  const { userId } = req.params;
  const sql = `
    SELECT transaction_id_text, timestamp, type, amount, sender_name, recipient_name 
    FROM transactions 
    WHERE user_id = ? 
    ORDER BY timestamp DESC 
    LIMIT 10
  `;
  db.all(sql, [userId], (err, rows) => {
    if (err) return res.status(500).json({ message: err.message });
    res.status(200).json(rows);
  });
});

// --- Endpoint de Exclusão de Conta ---
app.delete("/api/user", (req, res) => {
  const { cpf } = req.body;
  if (!cpf) {
    return res.status(400).json({ message: "CPF é obrigatório." });
  }
  const cleanCpf = cpf.replace(/\D/g, "");

  db.get("SELECT id FROM users WHERE cpf = ?", [cleanCpf], (err, user) => {
    if (err) {
      return res
        .status(500)
        .json({ message: "Erro ao procurar usuário.", error: err.message });
    }
    if (!user) {
      return res
        .status(404)
        .json({ message: "Usuário com este CPF não encontrado." });
    }
    const userId = user.id;
    db.serialize(() => {
      db.run("BEGIN TRANSACTION");
      let errorOccurred = false;
      const setErr = (err) => {
        if (err) errorOccurred = true;
      };
      db.run("DELETE FROM transactions WHERE user_id = ?", [userId], setErr);
      db.run("DELETE FROM accounts WHERE user_id = ?", [userId], setErr);
      db.run("DELETE FROM users WHERE id = ?", [userId], setErr);
      db.run(errorOccurred ? "ROLLBACK" : "COMMIT", [], (err) => {
        if (errorOccurred) {
          return res.status(500).json({
            message: "Falha ao apagar dados. A operação foi revertida.",
          });
        }
        if (err) {
          return res.status(500).json({
            message: "Erro ao finalizar a exclusão.",
            error: err.message,
          });
        }
        res.status(200).json({
          message: `Usuário (ID: ${userId}) e todos os dados associados foram apagados.`,
        });
      });
    });
  });
});

// --- Iniciar o Servidor ---
app.listen(PORT, () => {
  console.log(
    `Servidor backend ATUALIZADO rodando em http://localhost:${PORT}`
  );
});
