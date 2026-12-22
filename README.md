# Amigo Secreto

Aplicación para 10 participantes. HTML, CSS, JavaScript y Firebase Authentication + Cloud Firestore. La ruleta revela una asignación calculada al iniciar el sorteo mediante una permutación aleatoria sin puntos fijos. Los participantes inician sesión con un código individual y solo pueden acceder a su propio documento, incluso en otro dispositivo. El administrador conserva acceso a la base de datos. Los nombres y el avance son públicos, los códigos y resultados no.

## Activación gratuita

1. Crea un proyecto en https://console.firebase.google.com/ (plan Spark, sin Analytics).
2. Registra una aplicación web y copia el objeto `firebaseConfig` en `firebase-config.js`. Esa configuración es pública por diseño; **no incluyas claves privadas ni contraseñas**.
3. En Authentication > Sign-in method, habilita Email/Password. En Authentication > Users crea una cuenta para el administrador con correo y contraseña propios. Copia su UID en `firebase-config.js` como `adminUid`.
4. En Firestore Database crea una base en modo producción. En Rules copia `firestore.rules`, sustituye REEMPLAZAR_UID_ADMIN por el mismo UID y publica las reglas. Nunca actives reglas abiertas de escritura.
5. Publica el sitio en GitHub Pages desde Settings > Pages > Deploy from a branch > main > / (root).
6. En Authentication > Settings > Authorized domains, añade `vandamme355.github.io`; para pruebas locales, localhost.
7. Abre la aplicación, pulsa Administración e inicia sesión con la cuenta creada. Pulsa Crear invitaciones y sorteo. Descarga el archivo de códigos privados y comparte cada código exclusivamente con su participante. La creación de diez cuentas puede estar sujeta al límite de creación de usuarios de Firebase: si falla, conserva la sesión y reintenta más tarde. No publiques los códigos en GitHub.
8. Los participantes eligen su nombre, ingresan su código y giran. Si vuelven a ingresar, consultan el mismo resultado. El administrador puede reiniciar el sorteo, conservando las invitaciones.

## Desarrollo y verificaciones

`node --test logic.test.mjs` prueba las asignaciones, los códigos y el ángulo de la ruleta. Para abrir localmente: `python -m http.server 8080`, luego http://localhost:8080/. Sin Firebase configurado no se habilita el sorteo real.

Los códigos de invitación se guardan temporalmente en sessionStorage durante la configuración para facilitar reintentos. Descarga una copia privada antes de cerrar la pestaña. Si se pierde un código, el administrador debe cambiar la contraseña de esa cuenta en Firebase Authentication y comunicar la nueva al participante.

Limitación: un participante técnicamente avanzado puede consultar su propia asignación mediante la API antes de girar; nunca la de los demás. La ruleta es una animación de revelación, no el generador del sorteo.
