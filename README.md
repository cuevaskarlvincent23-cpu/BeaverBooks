# BeaverBooks for Android

1. Install Node.js (LTS) from nodejs.org and create a free account on expo.dev.
2. In `data.js`, replace APP_URL with your Vercel address.
3. Open a terminal in this folder and run:

       npm install
       npx eas-cli@latest login
       npx eas-cli@latest build -p android --profile preview

4. Say yes when asked to create the project and the Android keystore.
5. When the build finishes, open the link on your phone and install the APK.

The app needs internet. Changes you deploy to Vercel show up without rebuilding.
