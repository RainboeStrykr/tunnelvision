# Opening Tunnelvision for the first time

Tunnelvision isn't signed with a paid Apple Developer certificate, so macOS shows a warning the first time.
This is a one-time step.

1. Open the DMG and drag **Tunnelvision** into **Applications**.
2. Open Tunnelvision from Applications. macOS will say it can't verify the app. Click **Done** (not "Move to Bin").
3. Open **System Settings → Privacy & Security**, scroll down, and click **Open Anyway** next to Tunnelvision.
4. Enter your password and click **Open**. After this it launches normally.

Terminal alternative: `xattr -cr /Applications/Tunnelvision.app`, then open the app.
