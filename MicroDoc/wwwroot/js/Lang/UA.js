const LocUA = {
    Auth_Prompt: "Введіть ім'я/емейл",
    Auth_LoginSimple: "Спрощений вхід",
    Auth_LoginGoogle: "Вхід Google",
    Auth_Greeting: "Вітаю, {0}!",
    Auth_Logout: "Вихід",

    Auth_SimpleLoginFailed: "Спрощений вхід не вдався",

    Header_EditDomainOptions: "Редагувати налаштування Доменів",

    DomainOptions_LoadFailed: "Завантажити налаштування Доменів не вдалося",
    DomainOptions_SaveFailed: "Зберегти налаштування Доменів не вдалося",
    DomainOptions_MissingDomains: "Змінено налаштування Доменів\n\nНаступні домени відсутні: {0}. Потрібно оновити сторінку",

    TagTree_Search: "Пошук",
    TagTree_SearchPH: "Пошук",
    TagTree_New: "Новий тег",
    TagTree_Rename: "Перейменувати тег",
    TagTree_Move: "Перемістити тег",
    TagTree_Delete: "Видалити тег",
    TagTree_Reload: "Оновити дерево",

    TagTree_NewPrompt: "Створити новий тег у {0}? Введіть назву тега",
    TagTree_InvalidTagName: "Невірна назва тегу. Лише символи, цифри, підкреслення, дефіс, пробіли допустимі",
    TagTree_NewFailed: "Створити новий тег у {0} не вдалося",

    TagTree_RenamePrompt: "Перейменувати тег {0}? Введіть нову назву тега",
    TagTree_RenameFailed: "Перейменувати тег {0} у {1} не вдалося",

    TagTree_MovePrompt: "Перемістити тег {0}? Введіть цільовий тег (наприклад Domain/Options)",
    TagTree_InvalidTag: "Невірний тег. Лише символи, цифри, підкреслення, дефіс, пробіли (розділені /) допустимі",
    TagTree_MoveFailed: "Перемістити тег {0} у {1} не вдалося",

    TagTree_LoadFailed: "Завантажити дерево тегів не вдалося",

    TagTree_SwapTagsFailed: "Переставити теги не вдалося",

    TagTree_DeletePrompt: "Видалити тег {0}?",
    TagTree_DeleteFailed: "Видалити тег {0} не вдалося",

    DocMatrix_Reload: "Оновити матрицю документів",
    DocMatrix_MoveUp: "Перести вгору",
    DocMatrix_LoadDeepLevels: "Завантажити усі рівні",
    DocMatrix_Search: "Пошук",
    DocMatrix_SearchPH: "Пошук",
    DocMatrix_Print: "Друкувати колонку",
    DocMatrix_Misc: "Різне",

    DocMatrix_NewPrompt: "Введіть назву документа (без розширення)",
    DocMatrix_InvalidDocumentName: "Невірна назва документа. Лише символи, цифри, підкреслення, дефіс, пробіли допустимі",

    DocMatrix_NewImagePrompt: "Введіть назву зображення (без розширення)",
    DocMatrix_InvalidImageName: "Невірна назва зображення. Лише символи, цифри, підкреслення, дефіс, пробіли допустимі",

    DocMatrix_LoadFailed: "Завантажити матрицю документів не вдалося",

    Explorer_LoadFailed: "Завантажити експлорер не вдалося",

    Document_Copy: "Копіювати шлях документа",
    Document_Print: "Друкувати",
    Document_PrintImage: "Друкувати обране зображення",
    Document_Changes: "Показати журнал змін",
    Document_Diff: "Показати зміни",
    Document_ToggleViewEdit: "Переключити Перегляд/Редагування",
    Document_Delete: "Видалити",
    Document_Close: "Закрити",
    Document_SaveAndClose: "Зберегти та Закрити",

    Document_LoadFailed: "Завантажити документ {0} не вдалося",
    Document_DiffFailed: "Показати зміни документа {0} не вдалося",

    Document_OverridePrompt: "Документ {0}: {1} був змінений іншим користувачем. Завантажити зміни?",
    Document_DiscardPrompt: "Документ {0}: {1} був видалений іншим користувачем. Закрити редактор?",

    Document_SaveFailed: "Зберегти документ {0} не вдалося",

    Document_DeletePrompt: "Видалити документ {0}?",
    Document_DeleteFailed: "Видалити документ {0} не вдалося",

    Document_UploadImageFailed: "Зберегти зображення {0} не вдалося",

    DocChange_History: "Історія змін",
    DocChange_Version: "Версія документу",
    DocChange_Time: "Час зміни",
    DocChange_Author: "Автор",

    Print_EditDocument: "Редагувати виділений документ",
    Print_CopyHTML: "Копіювати HTML",
    Print_Print: "Друкувати",
    Print_PrintImages: "Друкувати зображення",
    Print_Close: "Закрити",

    ImgPreview_Close: "Закрити",

    Emoji_More: "Більше емоджі",
    Emoji_Help: "Додайте емоджі у цей список, залиште пробіли між Емоджі",

    ErrorCode_Exception: "Сталася неочікувана помилка на сервері",
    ErrorCode_DomainNotFound: "Домен не знайдено",
    ErrorCode_DomainDirectoryNotFound: "Папку домена не знайдено",
    ErrorCode_TagNotFound: "Тег не знайдено",
    ErrorCode_TagExists: "Тег вже створений",
    ErrorCode_RootTag: "Не дозволено - Кореневий тег",
    ErrorCode_MoveIntoNestedTag: "Переміщення у підпорядкований тег",
    ErrorCode_NestedTagsExists: "Наявні підпорядковані теги",
    ErrorCode_NestedDocumentsExists: "Наявні підпорядковані документи",
    ErrorCode_DocumentNotFound: "Документ не знайдено",
    ErrorCode_ImageNotFound: "Зображення не знайдено",
    ErrorCode_TagNotClosed: "Тег не закритий",
    ErrorCode_InvalidImageName: "Невірна назва зображення. Лише символи, цифри, підкреслення, дефіс, пробіли допустимі",
    ErrorCode_InvalidDomainName: "Невірна назва домену. Лише символи, цифри, підкреслення, дефіс, крапка допустимі",
    ErrorCode_InvalidParameters: "Невірні параметри",
    ErrorCode_NotImplemented: "Не реалізовано",
    ErrorCode_NotFound: "Не знайдено",
    ErrorCode_SimpleLoginNotSupported: "Спрощений вхід не підтримується",
    ErrorCode_SimpleLoginNotAllowed: "Спрощений вхід дозволено лише на localhost",
    ErrorCode_SimpleLoginEmptyEmail: "Порожній email",
    ErrorCode_SimpleLoginUnknownEmail: "Невідомий email"
};