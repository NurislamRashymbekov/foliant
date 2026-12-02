# Ожидаемый контракт API

Рабочая схема фронтенда. При подключении сверьте её с документацией вашего сервера.

| Метод | Путь | Ожидаемые данные |
|---|---|---|
| POST | /auth/login | `{email,password}` → `{token,user}` |
| GET | /auth/me | `{id,name,email,role,group}` |
| POST | /auth/password | `{currentPassword,newPassword}` |
| POST | /auth/forgot-password | `{email}` → нейтральное подтверждение запроса; сервер отправляет письмо |
| POST | /auth/reset-password | `{email,code,newPassword}` → сервер проверяет одноразовый код/токен и отзывает сессии |
| GET | /books?search=&category=&sort=&page=&size= | `{items,total}`; sort: new/title/popular |
| GET | /books/:id, /books/qr/:code | объект книги |
| GET | /books/:id/read | `{url}` |
| POST / PUT / DELETE | /books, /books/:id | multipart: title, author, categoryId, description, copies, cover, pdf |
| GET / POST / PUT / DELETE | /categories, /categories/:id | категория `{id,name}` |
| GET | /profile | `{user,loans,fines}` |
| GET | /admin/stats | `{books,issued,debtors,fines}` |
| GET / POST / PUT | /students, /students/:id | список студентов; карточка `{user,loans}`; создание `{name,email,group,password}`; изменение `{blocked}` |
| GET / POST | /loans | список выдач; создание `{studentId,bookId,days}` |
| PUT | /loans/:id/return, /loans/:id/pay | принять возврат / отметить оплату |

Модель книги: `{id,title,author,categoryId,description,cover,pdf,copies,available,code,createdAt,color}`. Модель выдачи: `{id,studentId,studentName,bookId,bookTitle,issuedAt,dueAt,returnedAt,status,fine,paid}`. Статусы: `ACTIVE`, `DUE_SOON`, `OVERDUE`, `RETURNED`. Ошибки: HTTP статус и JSON `{message}`. Форматы дат: YYYY-MM-DD. Поля и пути потребуется адаптировать к реальной документации.


При возврате книги клиент использует поле `fine` в ответе. При пустом ответе обновлённая сумма отображается в истории выдач.
