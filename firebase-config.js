// Configuración web de Firebase (no es un secreto; la seguridad la dan las reglas de Firestore).
// Obtenla con:  npx -y firebase-tools@latest apps:sdkconfig WEB <APP_ID> --project <PROJECT_ID>
// Mientras apiKey y projectId estén vacíos, la app guarda los datos solo en este navegador.
export const firebaseConfig = {
  apiKey: '',
  authDomain: '',
  projectId: '',
  storageBucket: '',
  messagingSenderId: '',
  appId: ''
};
