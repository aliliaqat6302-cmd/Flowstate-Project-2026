# FlowState presentation setup for Ali Liaqat

## 1. Ali ka Gmail tayyar karein

1. Ali apne Google account mein sign in kare aur [2-Step Verification](https://myaccount.google.com/signinoptions/two-step-verification) on kare.
2. [Google App Passwords](https://myaccount.google.com/apppasswords) khole, app ka naam **FlowState SMTP** rakhe aur naya App Password bana le. Spaces hata kar password seedha `server/.env` mein use kare. Isay chat, screenshots aur project files jo share hon un se bahar rakhein.
3. Agar Ali ke school ya work account mein App Password available na ho, Ali apna personal Gmail ya apne SMTP provider ka approved sender aur dedicated SMTP credentials use kar sakta hai.

[Google App Password guide](https://support.google.com/accounts/answer/185833) · [Google SMTP settings](https://knowledge.workspace.google.com/admin/gmail/send-email-from-a-printer-scanner-or-app)

## 2. Project aur PostgreSQL tayyar karein

Agar project isi PC par chal raha hai, `server/.env` mein maujood `DATABASE_URL` aur `JWT_SECRET` use karein. Agar Ali kisi doosre PC par project chalayega, Node.js aur PostgreSQL install kare aur [local setup](README.md#1-prerequisites) se dependencies aur database tayyar kare. Naye PC par hi `server/.env.example` ko `server/.env` mein copy karein. Isi PC ke demo records purane account ke workspace ke saath linked hain, is liye Ali ke naye account mein apne sample records add karein.

## 3. Real email delivery configure karein

Project ke andar `server/.env` khole. Neeche wali values update karein. `ALI_GMAIL_URL_ENCODED` ko Ali ke real Gmail se replace karein. SMTP URL ke username mein `@` ki jagah `%40` likhein. Email mein `+` ho to uski jagah `%2B` likhein. `SMTP_FROM` mein real address normal `@` ke saath rakhein.

```dotenv
SMTP_URL=smtps://ALI_GMAIL_URL_ENCODED:ALI_APP_PASSWORD_WITHOUT_SPACES@smtp.gmail.com:465
SMTP_FROM="Ali Liaqat <ALI_REAL_GMAIL>"
CLIENT_ORIGIN=http://localhost:5173
DEV_LOG_CODES=false
```

Agar koi doosra provider use ho, uske host, port, verified sender aur credentials lagayein. Port `465` ke liye `smtps://` aur STARTTLS port `587` ke liye `smtp://` use karein. Reset link mein `CLIENT_ORIGIN` aata hai. Localhost link usi PC par kholein jahan frontend chal raha ho.

## 4. SMTP check karein aur app restart karein

Agar API pehle se chal rahi hai, uske terminal mein `Ctrl+C` dabayein. Phir project root se PowerShell ke pehle terminal mein yeh chalayein.

```powershell
Set-Location server
npm.cmd run check:smtp
npm.cmd run dev
```

**SMTP connection verified** connection aur credentials confirm karta hai. Inbox delivery ke liye neeche wali rehearsal karein. Frontend pehle se chal raha ho to usi ko use karein. Warna doosre PowerShell terminal mein project root se yeh chalayein.

```powershell
npm.cmd run dev -- --port 5173 --strictPort
```

[Frontend](http://localhost:5173/) · [API health check](http://localhost:5173/api/health)

## 5. Ali ka account banayein aur rehearsal karein

1. [Create account](http://localhost:5173/register) par Ali apna real email aur ek alag FlowState password dale.
2. Email verify karne se pehle sign-in par verification screen aani chahiye. Inbox ya Spam se latest six-digit code uthaye aur **Verify email** dabaye. Code 10 minute valid hai. Naya code mangne se pehle 30 seconds rukhein.
3. Ali apne FlowState password se sign in kare. **Settings → Account** mein **Display name** ko **Ali Liaqat** kare aur save kare. **Settings → Branch** mein presentation ki business details set kare.
4. Sign out kare aur [Forgot Password](http://localhost:5173/forgot-password) par Ali ka email dale. Usi PC par inbox ka reset link khole, naya password set kare aur naye password se sign in kare. Link 30 minute valid hai aur ek martaba use hota hai.
5. Ali ke workspace mein product, opening stock aur POS ki sample sale add karein. Dashboard par revenue aur inventory check karein. Agar customer sign-in dikhana hai, Customers mein record ka key icon khol kar Ali ki access mein kisi test inbox ka address aur sign-in link use karein.

## Agar email na aaye

- **SMTP authentication failed** aaye to Gmail ka poora address, `%40`, aur Ali ka App Password check karein. App Password ke groups ke darmiyan spaces hata dein.
- **Connection check fail** ho to provider host, port aur internet connection verify karein. Configuration change ke baad API restart karein.
- **Connection check pass ho, inbox khali ho** to receiver ka address aur Spam check karein. Agar signup pehle se ho chuka hai, Sign in par existing password dalein, phir **Send a new code** use karein.
- **Reset link ghalat URL khol raha ho** to `CLIENT_ORIGIN` theek karein, API restart karein aur naya link request karein.
