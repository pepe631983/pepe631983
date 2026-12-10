# Clothing by Saurina

Control de créditos de la boutique. App estática (sin build) que guarda las cuentas en el navegador o, cuando se configura Firebase, en Cloud Firestore con inicio de sesión.

## Modos de almacenamiento

- **Local** (por defecto): si `firebase-config.js` está vacío, las cuentas se guardan en `localStorage` del navegador.
- **Nube (Firebase)**: con `firebase-config.js` completo, la app pide correo y contraseña (Firebase Authentication) y guarda en `users/{uid}/credits/{id}` de Firestore, con sincronización en tiempo real y caché sin conexión. Al primer inicio de sesión, si la nube está vacía, sube las cuentas que estaban guardadas en ese navegador.

## Activar Firebase

1. Crea un proyecto en Firebase y una app web:
   ```
   npx -y firebase-tools@latest login
   npx -y firebase-tools@latest projects:create <project-id> --display-name "Clothing by Saurina"
   npx -y firebase-tools@latest apps:create web saurina --project <project-id>
   npx -y firebase-tools@latest apps:sdkconfig WEB <APP_ID> --project <project-id>
   ```
2. Pega los valores en `firebase-config.js`.
3. En la consola de Firebase activa **Authentication > Correo y contraseña** y crea tu usuario. Después desactiva el registro de nuevos usuarios (Authentication > Configuración > Acciones de usuario) para que solo entre tu cuenta.
4. Crea la base de datos Firestore y publica las reglas:
   ```
   npx -y firebase-tools@latest firestore:databases:create "(default)" --location=<region> --project <project-id>
   npx -y firebase-tools@latest deploy --only firestore:rules --project <project-id>
   ```
5. En Authentication > Configuración > Dominios autorizados agrega el dominio donde publiques la app.

Las reglas (`firestore.rules`) son un prototipo: cada usuario solo lee y escribe sus propias cuentas, se validan los campos y no se permite borrar. Revísalas antes de compartir la app ampliamente.

## Probar localmente con emuladores

```
npx -y firebase-tools@latest emulators:start --only auth,firestore --project demo-saurina
cd saurina && python3 -m http.server 8123 --bind 127.0.0.1
```

Abre `http://127.0.0.1:8123/index.html?emulator=1` (el parámetro solo funciona en localhost). Crea un usuario en el emulador de Auth para iniciar sesión.

## Subir al repositorio

1. Clona el repositorio: `git clone https://github.com/pepe631983/pepe631983.git`
2. Mantén la carpeta `assets` (logo e icono) junto a `index.html`.
3. `git add .`, `git commit` y `git push`.
