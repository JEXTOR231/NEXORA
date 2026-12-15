# NEXORA · 0.2.0 preview

Windows 10/11 x64 desktop profiles. Local settings, no sign-in. Extract the entire archive and launch NEXORA.exe. To install for the current user, run Install.cmd instead. No admin access required. The preview is unsigned. Use trusted executable files only.

## Быстрый старт

1. Распакуйте весь архив. Запустите NEXORA.exe или Install.cmd для установки в папку пользователя.
2. Выберите профиль и добавьте нужные программы .exe. «Выбрать» меняет текущий профиль. «Включить» запускает его программы. Повторный запуск пропускается, если виден тот же путь процесса.
3. Введите «Кайдзен, включи игровой режим», «Кайдзен, включи рабочий режим» или «Кайдзен, включи режим разработки». Голос включается кнопкой на один запрос и требует System.Speech с русским распознавателем. «Совет» показывает локальную подсказку по порогам нагрузки. Генеративного ИИ нет.
4. Ctrl + Shift + Пробел открывает окно. Наведите мышь на панель для выбора профиля. GPU показывает суммарную нагрузку движков 3D с пределом 100%, прочерк означает отсутствие данных. PowerShell и CIM нужны для мониторинга. Автовыбор меняет профиль по первому приложению без запуска других программ.
5. Схема высокой производительности включается только по вашему выбору и при наличии в Windows. Для отмены используйте Настройки → Вернуть питание. После сбоя откройте приложение снова и восстановите схему. Приложения не закрываются. Частоты, BIOS и реестр не меняются.
6. Тест сравнивает время одинаковой вычислительной операции с запуском процесса. Он не измеряет FPS и не гарантирует ускорения.

Обновление вручную: закройте NEXORA и установите новую сборку. Для удаления сотрите папку %LOCALAPPDATA%\\NEXORA и ярлык в меню «Пуск». Настройки и история хранятся отдельно в %APPDATA%\\NEXORA. Удалите эту папку, если хотите сбросить их.

## Development

Node.js 22+ and npm. Run npm install, npm test and npm start from this directory. For a portable package, copy the app files, excluding node_modules and .git, into resources/app of the Windows Electron distribution matching package.json. Retain the runtime licenses and rename electron.exe to NEXORA.exe.

Windows integration testing is pending. [Issues](https://github.com/JEXTOR231/NEXORA/issues)
