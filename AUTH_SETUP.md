# Настройка входа

Для реальной регистрации и входа подключён Firebase Authentication.

1. Создай проект Firebase и добавь веб-приложение.
2. В Firebase Console открой **Authentication → Sign-in method** и включи **Email/Password** и **Google**.
3. В **Authentication → Settings → Authorized domains** добавь `localhost` и домен сайта.
4. Скопируй `.env.example` в `.env.local` и заполни значения из настроек веб-приложения Firebase.
5. Перезапусти `npm run dev`.

После настройки форма на главной и на странице аниме создаёт аккаунт по почте, выполняет вход и предлагает Google Sign-In. До настройки в форме появится сообщение о недостающей конфигурации.
