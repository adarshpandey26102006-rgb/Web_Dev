# GameHub — Local Login / Signup (No MongoDB)

This version runs locally without MongoDB, Firebase, Supabase, or an `.env` file.

## Run it

1. Open this `GameHub-Local-Login` folder in VS Code.
2. Open Terminal in this folder (the folder containing `package.json`).
3. Run:

   ```bash
   npm install
   npm start
   ```

4. Open **http://localhost:3000** in your browser.

Do not use Live Server on port 5500 for this full-stack version.

## How accounts are stored

- User records are saved in `data/users.json` on your computer.
- Passwords are stored as bcrypt hashes, not plain text.
- Login sessions are kept in the server's in-memory session store. If you stop/restart the server, log in again.
- The first signup automatically creates `data/users.json`.

## Important limitation

This is a local learning/demo setup, not a production authentication system. The JSON file and in-memory sessions are suitable for trying the project on your own computer, not for deploying a public website or handling real users. Do not use a password you use on other accounts.
