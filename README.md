# Kalam & Co. Book 01, Unit 01

The online book: page turning, full-page view with zoom, working audio, and a personal access code for each buyer.

## Put it online

1. **GitHub:** create a new repository and choose **Private**. This matters, because the book pages are in the `private` folder and a public repository would let anyone download them. Unzip this project and upload everything inside the folder.
2. **Vercel:** choose Add New > Project and import the repository. Keep the default settings.
3. Before you press Deploy, add these under **Environment Variables**:

| Name | Value |
|---|---|
| `BOOK_SECRET` | A long random text, 24 characters or more |
| `ADMIN_PASSWORD` | Your own password, 12 characters or more |

4. Press **Deploy**.

If you add or change a variable later, redeploy for it to take effect.

## Give a buyer the book

Open `https://your-site.vercel.app/admin`, enter your admin password and the buyer's name, and send them the link it makes. Keep the code in your own list of buyers.

## Cancel a code

Add the variable `BLOCKED_CODES` in Vercel with the code (separate several with commas), then redeploy. Don't change `BOOK_SECRET` unless you want to cancel every code at once.

## What the protection does

- Pages and audio are sent only to someone with a valid code.
- There is no PDF and no download button, and printing gives a blank page.
- The buyer's name is on every page after the cover.
- It cannot block screenshots, and a skilled person can still save page pictures.

## Try it on your computer

Needs Node.js 20.6 or newer. Copy `.env.example` to `.env`, fill it in, run `npm run dev`, then open http://localhost:3000.

## Folders

- `public`: the reader's design and code
- `private`: the book pages and the recording
- `api` and `lib`: the code check

Page turning uses page-flip (MIT License).
