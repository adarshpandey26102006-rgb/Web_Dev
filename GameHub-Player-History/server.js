const express = require("express");
const session = require("express-session");
const bcrypt = require("bcryptjs");
const rateLimit = require("express-rate-limit");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_DIR = path.join(__dirname, "data");
const USERS_FILE = path.join(DATA_DIR, "users.json");
const HISTORY_FILE = path.join(DATA_DIR, "game-history.json");
const GAME_PAGE = path.join(__dirname, "views", "game.html");

fs.mkdirSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(USERS_FILE)) fs.writeFileSync(USERS_FILE, "[]\n", { mode: 0o600 });
if (!fs.existsSync(HISTORY_FILE)) fs.writeFileSync(HISTORY_FILE, "[]\n", { mode: 0o600 });

function readUsers() { return JSON.parse(fs.readFileSync(USERS_FILE, "utf8")); }
function writeUsers(users) {
  const temp = `${USERS_FILE}.tmp`;
  fs.writeFileSync(temp, JSON.stringify(users, null, 2), { mode: 0o600 });
  fs.renameSync(temp, USERS_FILE);
}
function publicUser(user) { return { id: user.id, name: user.name, email: user.email }; }
function readHistory() { return JSON.parse(fs.readFileSync(HISTORY_FILE, "utf8")); }
function writeHistory(items) {
  const temp = `${HISTORY_FILE}.tmp`;
  fs.writeFileSync(temp, JSON.stringify(items, null, 2), { mode: 0o600 });
  fs.renameSync(temp, HISTORY_FILE);
}

app.disable("x-powered-by");
app.use(express.json({ limit: "10kb" }));
app.use(session({
  name: "gamehub.sid",
  secret: process.env.SESSION_SECRET || crypto.randomBytes(48).toString("hex"),
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: "lax", secure: false, maxAge: 7 * 24 * 60 * 60 * 1000 }
}));

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { message: "Too many attempts. Please try again later." }
});

app.post("/api/auth/signup", authLimiter, async (req, res) => {
  try {
    const name = String(req.body.name || "").trim();
    const email = String(req.body.email || "").trim().toLowerCase();
    const password = String(req.body.password || "");
    if (name.length < 2 || name.length > 60) return res.status(400).json({ message: "Name must be 2–60 characters." });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return res.status(400).json({ message: "Please enter a valid email address." });
    if (password.length < 8 || password.length > 72) return res.status(400).json({ message: "Password must be 8–72 characters." });

    const users = readUsers();
    if (users.some(user => user.email === email)) return res.status(409).json({ message: "This email is already registered. Please login." });
    const user = {
      id: crypto.randomUUID(), name, email,
      passwordHash: await bcrypt.hash(password, 12),
      createdAt: new Date().toISOString()
    };
    users.push(user);
    writeUsers(users);
    req.session.userId = user.id;
    return res.status(201).json({ message: "Account created.", user: publicUser(user) });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Server error. Please try again." });
  }
});

app.post("/api/auth/login", authLimiter, async (req, res) => {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();
    const password = String(req.body.password || "");
    const user = readUsers().find(item => item.email === email);
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) return res.status(401).json({ message: "Incorrect email or password." });
    req.session.userId = user.id;
    return res.json({ message: "Login successful.", user: publicUser(user) });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Server error. Please try again." });
  }
});

app.get("/api/auth/me", (req, res) => {
  if (!req.session.userId) return res.json({ user: null });
  const user = readUsers().find(item => item.id === req.session.userId);
  return res.json({ user: user ? publicUser(user) : null });
});

app.post("/api/auth/logout", (req, res) => {
  req.session.destroy(error => {
    if (error) return res.status(500).json({ message: "Could not logout." });
    res.clearCookie("gamehub.sid", { httpOnly: true, sameSite: "lax" });
    return res.json({ message: "Logged out." });
  });
});

const allowedGames = new Set(["Tic Tac Toe", "Memory Match", "Snake", "Number Guess", "Rock Paper Scissors", "Whack-a-Mole", "Reaction Test", "Simon Says", "Math Quiz", "Click Speed"]);
app.post("/api/history", (req, res) => {
  if (!req.session.userId) return res.status(401).json({ message: "Please login first." });
  const gameName = String(req.body.gameName || "");
  const score = Number(req.body.score);
  const won = req.body.won === true;
  if (!allowedGames.has(gameName) || !Number.isFinite(score) || score < 0 || score > 1000000)
    return res.status(400).json({ message: "Invalid game result." });
  const history = readHistory();
  history.push({ id: crypto.randomUUID(), userId: req.session.userId, gameName, score, won, playedAt: new Date().toISOString() });
  writeHistory(history);
  return res.status(201).json({ saved: true });
});
app.get("/api/history", (req, res) => {
  if (!req.session.userId) return res.status(401).json({ message: "Please login first." });
  const mine = readHistory().filter(item => item.userId === req.session.userId).sort((a,b) => new Date(b.playedAt)-new Date(a.playedAt));
  const byGame = new Map();
  for (const item of mine) {
    if (!byGame.has(item.gameName)) byGame.set(item.gameName, { gameName:item.gameName, plays:0, wins:0, bestScore:item.score, latestScore:item.score, latestAt:item.playedAt });
    const row = byGame.get(item.gameName);
    row.plays++;
    if (item.won) row.wins++;
    // For reaction time, a lower value is better; other games use higher score as better.
    if (item.gameName === "Reaction Test" || item.gameName === "Number Guess") row.bestScore = Math.min(row.bestScore, item.score);
    else row.bestScore = Math.max(row.bestScore, item.score);
  }
  return res.json({ summary:[...byGame.values()] });
});

function requireLogin(req, res, next) {
  if (!req.session.userId) return res.redirect("/");
  next();
}

app.get("/history", requireLogin, (req, res) => res.sendFile(path.join(__dirname, "public", "history.html")));
app.get("/game", requireLogin, (req, res) => res.sendFile(GAME_PAGE));
app.get("/game.html", requireLogin, (req, res) => res.sendFile(GAME_PAGE));

app.use(express.static(path.join(__dirname, "public"), { index: false }));
app.get("/", (req, res) => {
  if (req.session.userId) return res.redirect("/game");
  return res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.listen(PORT, () => console.log(`GameHub running at http://localhost:${PORT}`));
