# Deployment Guide: VegasTech on aaPanel

This guide provides step-by-step instructions to deploy your VegasTech (Next.js) project to a VPS running **aaPanel**.

## 1. Prerequisites

- A VPS with **aaPanel** installed.
- **Node.js Manager** installed via aaPanel App Store.
- **PM2 Manager** installed via aaPanel App Store (optional, but recommended).

## 2. Prepare the Code

1. **Build Locally**: Before uploading, ensure your project builds correctly.
   ```bash
   npm run build
   ```
2. **Transfer Files**: Upload your project files to the VPS (e.g., `/www/wwwroot/novashop`).
   - **Important**: Include the `.next`, `public`, `package.json`, `package-lock.json`, and `data` (if you want to keep initial DB) folders.
   - You do **not** need to upload `node_modules`.

## 3. Configure aaPanel

1. **Install Node.js**:
   - Open **Node.js Manager**.
   - Install **Node.js v22.5.0 or newer** (CRITICAL: Required for the built-in `node:sqlite` module).
   - Ensure this version is set as the **Command-line Version** in Node.js Manager.
2. **Add Project**:
   - In Node.js Manager, click **Add Project**.
   - **Project Directory**: Select your project folder (e.g., `/www/wwwroot/novashop`).
   - **Project Name**: `novashop`.
   - **Run Command**: `npm run start` (package.json is already configured for port 3009).
   - **Project Port**: `3009`.
   - **User**: `www`.
3. **Install Dependencies & Build**:
   - Click **Node.js Manager** > **Project List** > **Terminal** (or use SSH).
   - Run these commands in order:
     ```bash
     # 1. Install dependencies
     npm install

     # 2. Build the project
     npm run build
     ```

## 4. Database & Uploads Persistence (Permissions)

VegasTech stores SQLite data in `data/` and user-uploaded media (product images, category covers, banners) in `public/uploads/`.
- Ensure the `www` user has read/write permissions to both directories:
  ```bash
  # Permissions for SQLite database
  chown -R www:www /www/wwwroot/novashop/data
  chmod -R 755 /www/wwwroot/novashop/data

  # Permissions for uploaded images/media
  mkdir -p /www/wwwroot/novashop/public/uploads
  chown -R www:www /www/wwwroot/novashop/public/uploads
  chmod -R 755 /www/wwwroot/novashop/public/uploads
  ```

## 5. Domain & Reverse Proxy (aaPanel / Nginx)

1. **Add Domain**:
   - In Node.js Manager, click **Mapping** for your project.
   - Enter your domain name (e.g., `yourstore.com`).
   - aaPanel will automatically create a website entry and configure an Nginx reverse proxy to port `3009`.
2. **Nginx Media Serving (Recommended for High Performance)**:
   - Go to **Website** > Click your site name > **Configuration**.
   - Add this block inside `server { ... }` before any generic static file rules so Nginx serves uploads directly and with optimal caching:
     ```nginx
     location /uploads/ {
         alias /www/wwwroot/novashop/public/uploads/;
         expires 30d;
         access_log off;
         add_header Cache-Control "public, max-age=2592000, immutable";
     }
     ```
   - *Note: VegasTech also includes a built-in Next.js `/uploads/[...path]` dynamic route handler, so uploads will also work automatically even if Nginx proxy passes everything directly.*
3. **SSL**:
   - Go to **Website** > **Configuration** > **SSL**.
   - Use Let's Encrypt to generate a free certificate.

## 6. Environment Variables

If you have specific API keys (OpenAI, etc.), add them to a `.env.local` file in your project root on the VPS, or configure them in the Node.js Manager project settings.

## 7. Troubleshooting

- **next: command not found**: This means `node_modules` are missing or corrupted. Run `npm install` in the project terminal.
- **Could not find a production build**: This happens if the `.next` folder is missing or wasn't built on the server. Run `npm run build`.
- **Port Conflict**: If port 3000 is taken, use `npm run start -- -p 3009` in the Run Command and update the aaPanel project port and reverse proxy config to `3009`.
