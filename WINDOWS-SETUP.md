# FlowState setup on Windows

Ali, follow these steps to run FlowState on your laptop with your own local PostgreSQL database.

## 1. Extract the ZIP and install the tools

1. Right-click the ZIP in File Explorer and choose **Extract All**. Open the extracted `flowstate` folder. You should see `package.json`, `src`, `public`, and `server`. This is the **project folder** used in the steps below.
2. Select version **24 LTS** on the Node.js download page and use the Windows installer. Leave the installer defaults selected. Open a new PowerShell window and run `node.exe --version` and `npm.cmd --version`. Both commands should show a version. [Official Node.js download](https://nodejs.org/en/download)
3. Install **PostgreSQL 18** using the EDB Windows installer. Select **PostgreSQL Server**, **pgAdmin 4**, and **Command Line Tools**. Keep port **5432** if it is available. Choose and save the password the installer asks for. This is the password for the administrator user named `postgres`. You can skip Stack Builder. If PostgreSQL is already installed, use its existing port and administrator password. [PostgreSQL Windows download](https://www.postgresql.org/download/windows/) · [Installer steps](https://www.enterprisedb.com/docs/supported-open-source/postgresql/installing/windows/)

## 2. Create the database and its login

Generate a separate password for the FlowState database login. Run this in PowerShell and save the result somewhere private.

```powershell
node.exe -e "console.log(require('node:crypto').randomBytes(24).toString('hex'))"
```

1. Open Windows Start and search for **SQL Shell (psql)**.
2. Press **Enter** at the **Server**, **Database**, **Port**, and **Username** prompts to use the defaults `localhost`, `postgres`, `5432`, and `postgres`. If you installed PostgreSQL on a different port, type that port at the Port prompt. At the password prompt, enter the administrator password from the installer. Windows may show nothing while you type the password.
3. When you see `postgres=#`, enter this line and press **Enter**.

   ```sql
   CREATE ROLE flowstate_app LOGIN;
   ```

4. Enter the command below on its own line. When prompted twice, enter the separate password you just generated for FlowState.

   ```text
   \password flowstate_app
   ```

5. Enter the following lines one at a time. The first should return `CREATE DATABASE`. The second should say you are connected to database `flowstate` as user `flowstate_app`. If asked for a password, enter the separate FlowState database password.

   ```sql
   CREATE DATABASE flowstate OWNER flowstate_app;
   \connect flowstate flowstate_app
   ```

6. Type `\q` and press **Enter** to exit SQL Shell.

If you already created the same FlowState database and login, try the `\connect` line to check them. If SQL Shell is missing and PostgreSQL 18 is installed in the default location, open PowerShell and run `& "C:\Program Files\PostgreSQL\18\bin\psql.exe" -h 127.0.0.1 -p 5432 -U postgres -d postgres`.

[PostgreSQL Shell commands](https://www.postgresql.org/docs/18/app-psql.html) · [Database ownership](https://www.postgresql.org/docs/18/sql-createdatabase.html)

## 3. Install project dependencies

In File Explorer, open the project folder, click the address bar, type `powershell`, and press **Enter**. Run these two commands one at a time. Wait for each to finish.

```powershell
npm.cmd ci
npm.cmd --prefix server ci
```

## 4. Connect FlowState to PostgreSQL

1. In PowerShell, while still in the project folder, run the following commands. If you already created `server/.env` on this laptop, skip the copy command.

   ```powershell
   Copy-Item .\server\.env.example .\server\.env
   node.exe -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"
   notepad .\server\.env
   ```

2. In Notepad, replace the existing settings with the values below. Replace `DB_PASSWORD_HERE` with the password from **Step 2**. Replace `JWT_SECRET_HERE` with the long value printed by the command you just ran. If your PostgreSQL port is different, change `5432` in the database URL.

   ```dotenv
   HOST=127.0.0.1
   PORT=3001
   DATABASE_URL=postgresql://flowstate_app:DB_PASSWORD_HERE@127.0.0.1:5432/flowstate
   JWT_SECRET=JWT_SECRET_HERE
   JWT_EXPIRES_IN=7d
   CLIENT_ORIGIN=http://localhost:5173
   DEV_LOG_CODES=true
   ```

3. Press **Ctrl+S**. Keep each setting on a single line and keep the file named `.env`. The generated passwords use letters and numbers, so you can paste them directly. If you chose a database password with special characters, URL-encode them in `DATABASE_URL`. [PostgreSQL connection URL format](https://www.postgresql.org/docs/18/libpq-connect.html#LIBPQ-CONNSTRING-URIS)

## 5. Start the website

In your first PowerShell window, open the `server` folder and start the backend.

```powershell
Set-Location server
npm.cmd run dev
```

Wait for **[db] connected to PostgreSQL** and **FlowState API listening**. FlowState creates its tables automatically. Keep that window open.

Open a second PowerShell window in the **project folder** and start the website.

```powershell
npm.cmd run dev -- --port 5173 --strictPort
```

Open the health check first. You should see `{"ok":true}`. Then open FlowState. [Health check](http://localhost:5173/api/health) · [FlowState](http://localhost:5173/)

## 6. Create your FlowState account

1. Choose **Create an account** on the website. Enter your own email and choose a new website password.
2. With `DEV_LOG_CODES=true` and the two SMTP lines left commented out or absent, the six-digit verification code appears in the **backend PowerShell window**. Enter the code on the website, then sign in.
3. A new database starts empty. Add a sample product with opening stock and record a test sale to confirm that inventory and dashboard totals update.
4. For real inbox delivery, create an App Password in your Google account, configure the two settings below in `server/.env`, and set `DEV_LOG_CODES=false`. Replace the placeholders with your own details. Use `%40` in place of `@` in the encoded version of your email and remove spaces from the App Password. If the address contains `+`, encode it as `%2B`. [Google App Passwords](https://myaccount.google.com/apppasswords) · [Gmail SMTP settings](https://knowledge.workspace.google.com/admin/gmail/send-email-from-a-printer-scanner-or-app)

   ```dotenv
   SMTP_URL=smtps://ENCODED_GMAIL:APP_PASSWORD@smtp.gmail.com:465
   SMTP_FROM="Ali Liaqat <YOUR_GMAIL>"
   DEV_LOG_CODES=false
   ```

   Stop the backend with **Ctrl+C**. From the `server` folder, run `npm.cmd run check:smtp`. When it says **SMTP connection verified**, run `npm.cmd run dev` again. Confirm actual delivery by testing **Forgot password** and a new signup. Open password reset links on the laptop running FlowState.

## If something fails

| Error | What to check |
| --- | --- |
| `node` or `npm.cmd` is not recognized | Reopen PowerShell after installing Node.js. |
| Connection refused on port 5432 | Open Windows **Services**, make sure PostgreSQL is running, and confirm its port matches `DATABASE_URL`. |
| Password authentication failed for `flowstate_app` | Use the same app database password you entered at `\password flowstate_app`. From SQL Shell as `postgres`, you can run that command again to set a new app database password. |
| Database `flowstate` does not exist | Create the database in SQL Shell and confirm the database name and port in `DATABASE_URL`. |
| Port 3001 or 5173 is already in use | Stop the other copy of the app and try again. |
| The backend works but no verification email arrives | Check the backend terminal in local mode. For Gmail, check Spam and run `npm.cmd run check:smtp` from `server`. |

## What belongs in the ZIP

Include the current project files, both `package-lock.json` files, `.npmrc`, and `server/.env.example`. Leave your real `server/.env`, any `.env.local`, the two `node_modules` folders, and personal uploads out of the ZIP. Ali needs his own settings and credentials. PostgreSQL records live in the database. Existing demo data can be moved separately with a database backup if needed.
