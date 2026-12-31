/* Local Home Assistant room panel. No third-party assets or stored credentials. */
(() => {
  const TAG = 'hmi-room-panel';
  const ICONS = { settings:'cog-outline', minus:'minus', plus:'plus', light:'lamp-outline', water:'air-humidifier', power:'power', down:'chevron-down', heat:'fire', window:'window-closed-variant', back:'arrow-left', shield:'shield-lock-outline', auto:'auto-mode', moon:'weather-night', wind:'weather-windy', waves:'waves', clock:'clock-outline' };
  const icon = name => `<ha-icon icon="mdi:${ICONS[name] || name}"></ha-icon>`;
  const isValid = state => state && !['unknown','unavailable'].includes(state.state);
  const timezoneFor = (config,hass) => config.timezone || hass?.config?.time_zone || Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  function inNight(date, start, end, timezone) {
    const t=key=>tr({},null,key);
    const parts = new Intl.DateTimeFormat('en-GB', {timeZone:timezone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(date);
    const n = Number(parts.find(p=>p.type==='hour').value)*60+Number(parts.find(p=>p.type==='minute').value);
    const minutes = time => Number(time.split(':')[0])*60+Number(time.split(':')[1]);
    const a=minutes(start), b=minutes(end);
    return a===b || (a<b ? n>=a && n<b : n>=a || n<b);
  }
  // Compute an absolute deadline using HA's time zone, even when Android is
  // set to another zone. Recheck the offset across a daylight-saving change.
  function morningDeadline(now,end,timezone){
    const fmt=new Intl.DateTimeFormat('en-GB',{timeZone:timezone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
    const minutes=s=>Number(s.slice(0,2))*60+Number(s.slice(3,5));
    const left=(minutes(end)-minutes(fmt.format(now))+1440)%1440||1440;
    let ms=Math.floor(now.getTime()/60000)*60000+left*60000;
    const shift=(minutes(end)-minutes(fmt.format(ms))+2160)%1440-720;
    if(shift&&fmt.format(ms+shift*60000)===end)ms+=shift*60000;
    return ms;
  }
    // Only application-owned messages enter this catalogue; entity names and user text do not.
  const EN_MESSAGES = {
  "Значение": "Value",
  "Рамка": "Border",
  "Цветовые пороги": "Colour thresholds",
  "Изменить цветовые пороги": "Change colour thresholds",
  "Проверьте границы и цвета в макете.": "Check the limits and colours in the layout.",
  "Задать заново": "Reset ranges",
  "Цвет диапазона {0}": "Range {0} colour",
  "Начало диапазона {0}": "Start of range {0}",
  "Подпись диапазона {0}": "Range {0} caption",
  "Удалить диапазон {0}": "Remove range {0}",
  "От": "From",
  "До {0}": "Below {0}",
  "+ Диапазон": "+ Range",
  "«От» включает границу. Сравнение идёт до округления. Подпись необязательна.": "“From” includes the limit. The original reading is compared before rounding. Captions are optional.",
  "Предпросмотр": "Preview",
  "К данным HA": "Use live data",
  "Пробное значение": "Test value",
  "Точное пробное значение": "Exact test value",
  "Введите числа по возрастанию без повторов.": "Enter increasing numbers without duplicates.",
  "Для окраски нужны числовые данные. Для проверки используйте ползунок.": "Colours require a numeric reading. Use the slider to preview.",
  "Если значок не задан, появится цветная точка.": "A coloured dot appears if no icon is set.",
  "Цвет фона смешивается с основным фоном показателя.": "The range colour tints the original indicator background.",
  "Тест": "Test",
  "Данные HA": "Live data",
  "Открыто": "Open",
  "Закрыто": "Closed",
  "Диапазон": "Range",
  "Температура не подтверждена": "Temperature not confirmed",
  "Нет связи с Home Assistant": "Disconnected from Home Assistant",
  "Восстановить черновик": "Restore draft",
  "Есть несохранённые изменения": "You have unsaved changes",
  "Черновик можно восстановить, пока открыто редактирование этой карточки в Home Assistant.": "You can restore this draft while the card editor remains open in Home Assistant.",
  "Продолжить редактирование": "Continue editing",
  "Закрыть с черновиком": "Close and keep draft",
  "Отбросить изменения": "Discard changes",
  "Киоск поддерживает яркость от 3,5 до 90 %. Значения применяются при загрузке панели и смене экрана часов.": "Kiosk brightness ranges from 3.5 to 90%. It applies when the panel loads and when the clock opens or closes.",
  "Нет места для ссылок. Освободите место в служебном меню.": "No space for links. Free up some space in the service menu.",
  "Показывает значение или статус любой сущности. Нажатие не выполняет команды.": "Displays the value or state of any entity. Tapping does not send commands.",
  "По левому краю": "Align left",
  "По центру": "Align centre",
  "По правому краю": "Align right",
  "Подсветка и рамка": "Soft highlight and outline",
  "Только значок": "Icon only",
  "Заливка акцентом": "Accent fill",
  "Без подсветки": "No highlight",
  "Общий стиль элементов": "Shared element style",
  "Выравнивание содержимого": "Content alignment",
  "Активная кнопка": "Active button",
  "Цвет акцента": "Accent colour",
  "Фон мягкой подсветки": "Soft highlight background",
  "Фон подсветки": "Highlight background",
  "Реакция на нажатие": "Press feedback",
  "Вернуть цвета темы": "Restore theme colours",
  "Элементы наследуют общий стиль. Свои настройки доступны справа у выбранного элемента.": "Elements inherit the shared style. Override it on the right for a selected element.",
  "Изменить общий стиль элементов": "Change shared element style",
  "Как у панели": "Inherit from panel",
  "Цвет состояния": "State colour",
  "Наследовать подсветку панели": "Inherit panel highlight",
  "Сохранить настройки": "Save settings",
  "Сохраняю настройки панели…": "Saving panel settings…",
  "Сохранение настроек в HA не устанавливает приложение и не меняет Android.": "Saving settings in HA does not install the app or change Android.",
  "Введённые поля запоминаются в этом браузере.": "Entered values are remembered in this browser.",
  "Браузер не сохранил черновик. Используйте «Сохранить настройки».": "The browser could not remember the draft. Use Save settings.",
  "Настройки сохранены в HA. Для применения на Android нажмите «Установить приложение и киоск».": "Settings saved in HA. To apply them on Android, click Install app & kiosk.",
  "Не удалось сохранить настройки панели в HA. Попробуйте ещё раз.": "Could not save the panel settings in HA. Try again.",
  "Укажите название панели и корректный режим киоска.": "Enter a panel name and a valid kiosk mode.",
  "Отменить постановку": "Cancel arming",
  "Отпуск": "Vacation",
  "Особый": "Custom",
  "Охрана на время отъезда": "Protection while you are away",
  "Охрана с исключением отдельных зон": "Protection with selected zones bypassed",
  "Охрана: отпуск": "Armed on vacation",
  "Особая охрана": "Armed with bypass",
  "Ответ не получен. Проверьте результат в HA.": "No response. Check the result in HA.",
  "Дома": "Home",
  "Ушёл": "Away",
  "Ночь": "Night",
  "Вы дома": "You are at home",
  "Никого нет дома": "Nobody is at home",
  "Ночной режим": "Night mode",
  "Проверьте связь с Home Assistant": "Check the connection to Home Assistant",
  "Выберите режим охраны": "Choose an arming mode",
  "Можно выйти из дома": "You can leave home",
  "Проверьте дом и снимите охрану": "Check your home and disarm",
  "Управление охраной": "Alarm controls",
  "Состояние охраны": "Alarm status",
  "Режим охраны": "Arming mode",
  "Дождитесь изменения состояния или снимите охрану": "Wait for the state to change or disarm",
  "Режимы охраны не включены": "No arming modes are enabled",
  "Ожидание подтверждения…": "Waiting for confirmation…",
  "Включить охрану": "Arm alarm",
  "Потребуется код доступа": "An access code is required",
  "Подтверждение состояния — от Home Assistant": "State is confirmed by Home Assistant",
  "Код для этого действия не требуется": "No code is required for this action",
  "Код доступа": "Access code",
  "Подтвердите действие": "Confirm the action",
  "Код проверяет сигнализация": "The alarm validates the code",
  "Код проверяет сценарий HA": "The HA script validates the code",
  "Удалить цифру": "Delete digit",
  "Сброс": "Clear",
  "Этот режим не поддерживается сигнализацией": "This mode is not supported by the alarm",
  "Команда не выполнена. Проверьте код и доступ.": "Command failed. Check your code and access.",
  "Операция прервана. Проверьте состояние в HA.": "The operation was interrupted. Check its state in HA.",
  "Нет подтверждения. Проверьте код и состояние в HA.": "No confirmation. Check your code and the state in HA.",
  "Открывает экран управления охраной в стиле панели. Доступные режимы и проверку кода определяет сигнализация HA.": "Opens alarm controls in the panel style. Available modes and code validation are provided by the HA alarm.",
  "+ Добавить параметр": "+ Add control",
  "+ Меню": "+ Menu",
  "+ Экран": "+ Screen",
  ": включить / выключить": ": turn on / off",
  "Android-панель": "Android panel",
  "HA не вернул результат. Приложение могло установиться частично. Сначала выполните проверку подключения.": "HA did not return a result. The app may be partially installed. Check the connection first.",
  "IP из настроек Android": "IP from Android settings",
  "IP панели": "Panel IP",
  "PIN и доступ": "PIN & access",
  "PIN создаётся на панели при первом запуске. Вход в HA — там же. Мастер не удаляет учётные записи, не выполняет сброс, не меняет существующий PIN и не отключает отладку. Установка приложения не отменяется стрелками редактора макета.": "Create a PIN on the panel at first launch, then sign in to HA there. This wizard does not remove accounts, reset the device, change an existing PIN or disable debugging. Layout undo cannot undo app installation.",
  "{0} × {1} · изменения ещё не опубликованы": "{0} × {1} · changes not yet applied",
  "· Вернуть:": "· Redo:",
  "· Влажность": "· Humidity",
  "· Вода": "· Water",
  "· альбомная": "· landscape",
  "· квадрат": "· square",
  "· книжная": "· portrait",
  "· нет у сущности": "· not supported by this entity",
  "· скрыт": "· hidden",
  "Авто": "Auto",
  "Адрес дашборда на панели": "Dashboard URL on the panel",
  "Без касаний, секунд": "Idle timeout, seconds",
  "Белый свет": "White light",
  "В комнате": "Room temperature",
  "В файле нет макета панели": "The file does not contain a panel layout",
  "Ваш текст": "Your text",
  "Введите код": "Enter code",
  "Введите цифровой код": "Enter a numeric code",
  "Ввести код": "Enter code",
  "Вернуть отменённое действие": "Redo an action",
  "Вернуть →": "Redo →",
  "Вернуть:": "Redo:",
  "Вернуться назад": "Go back",
  "Включение / выключение": "Power",
  "Включено": "On",
  "Включить": "Turn on",
  "Включить / выключить": "Turn on / off",
  "Включить белый свет": "Turn on white light",
  "Включить или выключить ночник": "Turn the light on or off",
  "Включить или выключить увлажнитель": "Turn the humidifier on or off",
  "Включён": "On",
  "Владелец устройства:": "Device owner:",
  "Влажность": "Humidity",
  "Внизу списка — верхний слой.": "Items at the bottom appear on top.",
  "Вода": "Water",
  "Восстановить исходное меню": "Restore default menu",
  "Восстановить исходный макет": "Restore default layout",
  "Восстановить шаблон": "Restore template",
  "Время и температура на ночной заставке сохраняются. PIN и защита от детей настраиваются на самой панели через служебное меню.": "The night screen keeps the time and room temperature. Set the PIN and child lock in the panel's service menu.",
  "Выберите": "Choose",
  "Выберите режим": "Choose a mode",
  "Выберите сигнализацию": "Choose an alarm",
  "Выберите сигнализацию или сценарий HA. Для сигнализации код проверяет её интеграция. Сценарий получает поле code и возвращает valid: true / false. Правильный PIN в карточке не хранится.": "Choose a HA alarm or script. The alarm integration validates its code. A script receives the code field and returns valid: true / false. The card does not store the correct PIN.",
  "Выберите сигнализацию или сценарий в конструкторе": "Choose an alarm or script in the builder",
  "Выберите сущность": "Choose an entity",
  "Выберите экран / меню": "Choose a screen / menu",
  "Выберите экран или меню в конструкторе": "Choose a screen or menu in the builder",
  "Выбрать датчик температуры": "Choose temperature sensor",
  "Выбрать дополнительную сущность": "Choose extra entity",
  "Выбрать параметры устройства": "Choose device controls",
  "Выбрать температуру на заставке": "Choose night screen temperature sensor",
  "Выбрать устройство": "Choose device",
  "Выйти из киоска": "Exit kiosk",
  "Выключен": "Off",
  "Выключено": "Off",
  "Выключить": "Turn off",
  "Высота": "Height",
  "Высота, px": "Height, px",
  "Выход и настройки защищены PIN": "Exit and settings are protected by a PIN",
  "Выход из киоска": "Exit kiosk",
  "Главный": "Main",
  "Готовый размер": "Size preset",
  "Датчик для ночных часов": "Night screen temperature sensor",
  "Датчик температуры": "Temperature sensor",
  "Действие сигнализации": "Alarm action",
  "Действия при нажатии": "Tap actions",
  "Добавить": "Add",
  "Добавить дополнительный параметр": "Add extra control",
  "Добавить элемент": "Add element",
  "Добавьте отдельный регулятор влажности, подсветку, переключатель или датчик, если они представлены другими сущностями HA.": "Add a humidity control, backlight, switch or sensor if HA provides it as a separate entity.",
  "Дополнительные сущности": "Extra entities",
  "Единица": "Unit",
  "Желаемая": "Target",
  "Заголовок": "Title",
  "Заголовок комнаты": "Room heading",
  "Заголовок меню": "Menu title",
  "Загрузить макет": "Import layout",
  "Загрузка…": "Loading…",
  "Закрыть": "Close",
  "Заменит макет и очистит привязки устройств. Можно отменить стрелкой назад.": "Replaces the layout and clears entity bindings. You can undo this change.",
  "Запрашивать каждый раз": "Ask every time",
  "Защита выключена": "Protection is off",
  "Защита детей, выход и возврат остаются системными элементами. Их можно передвигать и оформлять. Доступ к этому меню на панели защищён PIN киоска.": "Child lock, exit and back remain system controls. You can move and style them. The kiosk PIN protects access to this menu on the panel.",
  "Защита от детей": "Child lock",
  "Защита управляется на самой панели": "Protection is managed on the panel",
  "Знаков после запятой": "Decimal places",
  "Значок": "Icon",
  "Значок MDI": "MDI icon",
  "Изменения ещё не опубликованы": "Changes not yet applied",
  "Изменит цвета и скругления всех экранов и меню. Устройства и положение элементов сохранятся.": "Changes colours and corners on all screens and menus. Keeps entities and element positions.",
  "Изменить видимость": "Change visibility",
  "Изменить высоту": "Change height",
  "Изменить действие при нажатии": "Change tap action",
  "Изменить действие сигнализации": "Change alarm action",
  "Изменить значок": "Change icon",
  "Изменить настройки": "Change settings",
  "Изменить оформление всех экранов": "Change appearance on all screens",
  "Изменить переход": "Change navigation",
  "Изменить размер всей панели": "Resize the whole panel",
  "Изменить размер значка": "Change icon size",
  "Изменить размер панели": "Resize panel",
  "Изменить размер подписи": "Change caption size",
  "Изменить размер текста": "Change text size",
  "Изменить размер элемента": "Resize element",
  "Изменить скругление": "Change corner radius",
  "Изменить служебное меню": "Change service menu",
  "Изменить текст": "Change text",
  "Изменить фон": "Change background",
  "Изменить цвет значка": "Change icon colour",
  "Изменить цвет текста": "Change text colour",
  "Изменить ширину": "Change width",
  "Имя из Home Assistant": "Name from Home Assistant",
  "Использовать имя из HA": "Use name from HA",
  "Использовать имя из Home Assistant": "Use name from Home Assistant",
  "Киоск ещё не подключён": "Kiosk is not connected yet",
  "Климат и комфорт": "Climate & comfort",
  "Кнопка «Показать часы»": "Show clock button",
  "Кнопка режима на главном экране": "Mode button on the main screen",
  "Кнопка устройства": "Device button",
  "Код": "Code",
  "Код принят": "Code accepted",
  "Комната": "Room",
  "Конец ночи": "Night ends",
  "Конструктор настенной панели": "Wall panel builder",
  "Конструктор панели": "Panel builder",
  "Версия загруженного конструктора": "Loaded builder version",
  "Новая версия загрузится после закрытия редактора. Сохраните изменения.": "The new version will load after you close the editor. Save your changes.",
  "Контрастный": "High contrast",
  "Копировать элемент": "Duplicate element",
  "Копия": "Duplicate",
  "Макет": "Layout",
  "Макет загружен. Проверьте устройства для этой комнаты.": "Layout imported. Check the entities for this room.",
  "Макет панели 480 на 480 пикселей": "480 by 480 pixel panel layout",
  "Макет панели {0} на {1} пикселей": "{0} by {1} pixel panel layout",
  "Макет скачан. В другой карточке нажмите «Загрузить макет».": "Layout downloaded. Use Import layout in another card.",
  "Макс.": "Max.",
  "Максимальный": "Maximum",
  "Максимум 40 элементов": "Maximum 40 elements",
  "Максимум 9 дополнительных экранов и меню": "Maximum 9 extra screens and menus",
  "Мастер доступен после установки и включения интеграции Home Panel.": "Install and enable the Home Panel integration to use this wizard.",
  "Масштаб": "Zoom",
  "Масштабировать элементы": "Scale elements",
  "Меню": "Menu",
  "Меню открывается кнопкой «Открыть экран / меню». Вверху всегда остаётся кнопка возврата.": "Menus open with an Open screen / menu button. A back button always remains at the top.",
  "Минимализм": "Minimal",
  "Можно вернуть:": "Redo available:",
  "Можно добавить не более 9 экранов и меню": "You can add up to 9 screens and menus",
  "Можно отменить: {0}{1}": "Undo available: {0}{1}",
  "На панели создайте PIN из 4 цифр, затем войдите в HA.": "Create a 4-digit PIN on the panel, then sign in to HA.",
  "На слой выше": "Bring forward",
  "На слой ниже": "Send backward",
  "На устройстве: шестерёнка → «PIN и доступ». Там меняется PIN и выбирается интервал повторного запроса: каждый раз, 30 секунд, 1, 5 или 10 минут. Настройки хранятся отдельно на каждой панели.": "On the device: gear → PIN & access. Change the PIN and choose when to ask again: every time, after 30 seconds, 1, 5 or 10 minutes. Each panel stores its own settings.",
  "На экране может быть не более 40 элементов": "A screen can contain up to 40 elements",
  "Нажмите любой элемент на сетке или в списке слева, чтобы изменить его положение, размер, значок и цвет. Слева можно добавить свои элементы.": "Select an element on the canvas or in the list to change its position, size, icon and colour. Add your own elements on the left.",
  "Назад": "Back",
  "Назад из меню": "Back from menu",
  "Название": "Name",
  "Название вкладки": "Tab title",
  "Название и состояние": "Name and state",
  "Название комнаты": "Room name",
  "Направление": "Direction",
  "Настраивается на самой панели": "Set up on the panel",
  "Настроить перелистывание": "Configure swiping",
  "Настроить полный киоск — назначить приложение владельцем устройства": "Set up full kiosk — make the app the device owner",
  "Настройка Android-панелей доступна только администратору Home Assistant.": "Only a Home Assistant administrator can set up Android panels.",
  "Настройки экрана": "Screen settings",
  "Насыщенность": "Saturation",
  "Начало ночи": "Night starts",
  "Не выбрано": "Not selected",
  "Не запрашивать:": "Do not ask for:",
  "Не удалось выполнить проверку:": "Connection check failed:",
  "Не удалось выполнить:": "Action failed:",
  "Не удалось загрузить:": "Import failed:",
  "Не удалось открыть сигнализацию. Проверьте подключение.": "Could not open the alarm. Check the connection.",
  "Не удалось проверить код или выполнить команду": "Could not validate the code or perform the action",
  "Неверное время": "Invalid time",
  "Неверный код": "Invalid code",
  "Неверный экран": "Invalid screen",
  "Неверный элемент макета": "Invalid layout element",
  "Недоступен": "Unavailable",
  "Недоступно": "Unavailable",
  "Неизвестный часовой пояс": "Unknown time zone",
  "Нет данных": "No data",
  "Нет изменений": "No changes",
  "Нечего возвращать": "Nothing to redo",
  "Нечего отменять": "Nothing to undo",
  "Ничего не делать": "Do nothing",
  "Новая комната": "New room",
  "Новая панель": "New panel",
  "Ночная заставка": "Night screen",
  "Ночная охрана": "Night armed",
  "Ночник": "Bedside light",
  "Показать в служебном меню «Гасить экран вместо часов»": "Show “Turn screen off instead of clock” in the service menu",
  "На каждой панели режим включается отдельно и сохраняется на следующие ночи. Первое касание только будит экран. Нужен киоск 1.4.0 и совместимая панель.": "Each panel remembers its own choice for future nights. The first tap only wakes the screen. Requires kiosk 1.4.0 and compatible hardware.",
  "Гасить экран вместо часов": "Turn screen off instead of clock",
  "{0}–{1} · Через {2} с без касаний": "{0}–{1} · After {2} s idle",
  "Включается на самой панели": "Set on the panel",
  "Обновите киоск до 1.4.0": "Update the kiosk to 1.4.0",
  "Отключение недоступно на этой панели": "Screen off unavailable on this panel",
  "Не удалось выключить экран. Оставлены часы.": "Could not turn the screen off. Keeping the clock.",
  "Ночное расписание": "Night schedule",
  "Ночные часы": "Night clock",
  "Ночные часы:": "Night clock:",
  "Ночные часы: {0}–{1}\nПосле {2} с без касаний": "Night clock: {0}–{1}\nAfter {2} s of inactivity",
  "Нужен Android 8 или новее.": "Android 8 or later is required.",
  "Нужна установленная и включённая интеграция Home Panel.": "The Home Panel integration must be installed and enabled.",
  "Обновите приложение киоска для настройки PIN": "Update the kiosk app to configure the PIN",
  "Обогрев": "Heating",
  "Обратное": "Reverse",
  "Обычные экраны переключаются горизонтальным свайпом. Меню в перелистывании не участвуют.": "Swipe horizontally to switch screens. Menus are not included in swiping.",
  "Ожидание": "Pending",
  "Ожидание состояния сигнализации…": "Waiting for alarm state…",
  "Окно / дверь": "Window / door",
  "Окно закрыто": "Window closed",
  "Окно открыто": "Window open",
  "Окно: нет данных": "Window: no data",
  "Опустить слой": "Send backward",
  "Основной экран": "Main screen",
  "Оставьте место для кнопок возврата, защиты и выхода": "Leave room for the back, protection and exit buttons",
  "От 240 до 4096 px по каждой стороне. Размер общий для всех экранов и меню. Элементы за границей будут сдвинуты внутрь. На устройстве макет вписывается целиком, сохраняя пропорции.": "240–4096 px on each side. All screens and menus share this size. Elements outside the canvas move inside. The whole layout fits the device while keeping its proportions.",
  "Отдельная кнопка питания": "Separate power button",
  "Открывает штатную клавиатуру сигнализации HA. Код проверяет сама сигнализация.": "Opens the standard HA alarm keypad. The alarm validates the code.",
  "Открыть": "Open",
  "Открыть конструктор": "Open builder",
  "Открыть параметры": "Open controls",
  "Открыть служебное меню в конструкторе": "Edit service menu in builder",
  "Открыть экран / меню": "Open screen / menu",
  "Отмена": "Cancel",
  "Отменить действие": "Undo an action",
  "Отменить:": "Undo:",
  "Отступ сверху": "Top offset",
  "Отступ слева": "Left offset",
  "Оттенок": "Hue",
  "Оформление": "Appearance",
  "Охрана: дома": "Home armed",
  "Охрана: никого нет": "Away armed",
  "Панель": "Panel",
  "Панель комнаты": "Room panel",
  "Панель любого размера с визуальным конструктором": "Panel of any size with a visual builder",
  "Панель умного дома": "Smart home panel",
  "Параметры не выбраны или недоступны для этого устройства.": "Controls are not selected or not supported by this device.",
  "Передаст адрес дашборда и запросит включение защиты; запустит приложение.": "Sends the dashboard URL, requests protection and starts the app.",
  "Переименовать параметр": "Rename control",
  "Переименовать экран": "Rename screen",
  "Переименовать элемент": "Rename element",
  "Переключать экраны свайпом": "Swipe to switch screens",
  "Переместить элемент": "Move element",
  "Перетаскивайте элементы, тяните за углы.": "Drag elements and resize them using their corners.",
  "Питание": "Power",
  "По выбранному флажку назначит приложение владельцем устройства, если это разрешает Android.": "If selected, makes the app the device owner when Android permits it.",
  "По окну": "Fit",
  "Поворот": "Oscillation",
  "Подключаюсь к Android. При запросе подтвердите отладку на панели…": "Connecting to Android. Approve debugging on the panel if asked…",
  "Подключение проверено. Теперь можно установить приложение. Проверка действует 5 минут.": "Connection verified. You can install the app now. The check is valid for 5 minutes.",
  "Подложка": "Background shape",
  "Поднять слой": "Bring forward",
  "Подпись": "Caption",
  "Подтвердить": "Confirm",
  "Показатель": "Sensor",
  "Показать или скрыть кнопку": "Show or hide button",
  "Показать ночные часы": "Show night clock",
  "Показать часы": "Show clock",
  "Показывать на панели": "Show on panel",
  "Положение и размер, px": "Position and size, px",
  "Порт ADB": "ADB port",
  "После {0} с без касаний": "After {0} s of inactivity",
  "После минуты без касаний": "After one minute of inactivity",
  "После настройки проверьте автозапуск перезагрузкой панели.": "After setup, restart the panel to check automatic startup.",
  "После применения нажмите «Сохранить» в Home Assistant.": "After applying, click Save in Home Assistant.",
  "Постановка на охрану": "Arming",
  "Появятся только возможности, которые предоставляет выбранная сущность HA. Изменение регулятора света может включить светильник.": "Only features provided by the selected HA entity appear. Adjusting a light control may turn the light on.",
  "Предпросмотр показывает данные HA. Управление устройствами здесь отключено.": "The preview displays HA data. Device controls are disabled here.",
  "Прежний PIN сохранён. Проверьте открытый экран на панели.": "The existing PIN is kept. Check the screen on the panel.",
  "При изменении размера": "When resizing",
  "Применить макет": "Apply layout",
  "Применить оформление": "Apply appearance",
  "Применить шаблон": "Apply template",
  "Применить шаблон без устройств": "Apply unbound template",
  "Проверит, что по IP находится то же устройство и Android не старше требований приложения.": "Verifies the same device is at this IP and its Android version meets the app requirements.",
  "Проверить подключение": "Check connection",
  "Проверка подключится к указанному IP по ADB и прочитает сведения об Android. Установка начнётся только отдельной кнопкой.": "The check connects to this IP over ADB and reads Android information. Installation starts only with its separate button.",
  "Проверка…": "Checking…",
  "Прямое": "Forward",
  "Пустая панель": "Blank panel",
  "Пустая подпись — имя из Home Assistant. Переименование в HA автоматически появится на панели.": "Leave the caption empty to use the Home Assistant name. Renaming it in HA updates the panel automatically.",
  "Размер всей панели": "Whole panel size",
  "Размер значка": "Icon size",
  "Размер и ориентация панели": "Panel size & orientation",
  "Размер панели: {0} × {1}. Изменение можно отменить стрелкой назад.": "Panel size: {0} × {1}. You can undo this change.",
  "Размер подписи": "Caption size",
  "Размер текста": "Text size",
  "Размещайте элементы мышью, меняйте значки, размеры и устройства. Настройки сохраняются в этой карточке.": "Drag elements and change icons, sizes and entities. Settings are saved in this card.",
  "Режим": "Mode",
  "Режим киоска ещё не настроен": "Kiosk mode is not set up yet",
  "Режим увлажнителя": "Humidifier mode",
  "Режим:": "Mode:",
  "Свет": "Light",
  "Светлая": "Light",
  "Световые эффекты": "Light effects",
  "Свой размер": "Custom size",
  "Своя подпись (необязательно)": "Custom caption (optional)",
  "Сейчас в комнате": "Current room temperature",
  "Сигнализация HA": "HA alarm",
  "Сигнализация или сценарий": "Alarm or script",
  "Сигнализация недоступна": "Alarm is unavailable",
  "Системный элемент киоска: положение, размер и оформление редактируются. Он остаётся доступным в служебном меню.": "System kiosk control: you can edit its position, size and style. It remains available in the service menu.",
  "Скачать макет": "Export layout",
  "Скопирует APK из интеграции и установит его с сохранением данных.": "Copies the APK bundled with the integration and installs it while keeping data.",
  "Скорость / мощность": "Speed / power",
  "Скругление": "Corner radius",
  "Служебное меню": "Service menu",
  "Служебное меню ⚙": "Service menu ⚙",
  "Снята с охраны": "Disarmed",
  "Снятие с охраны": "Disarming",
  "Снять с охраны": "Disarm",
  "Создайте экран или меню — здесь появятся ссылки на них.": "Create a screen or menu to add its link here.",
  "Создать меню": "Create menu",
  "Создать экран": "Create screen",
  "Состояние защиты": "Protection status",
  "Состояние киоска": "Kiosk status",
  "Состояние: {0}{1}{2}": "State: {0}{1}{2}",
  "Сохранить размер элементов": "Keep element sizes",
  "Сохранённые панели": "Saved panels",
  "Спокойный": "Calm",
  "Средний": "Medium",
  "Ссылки в служебном меню": "Service menu links",
  "Ссылки меню": "Menu links",
  "Статус не изменился. Проверьте код и связь.": "The state did not change. Check the code and connection.",
  "Стиль": "Style",
  "Стрелки — перемещение; Shift + стрелки — размер.": "Arrow keys move; Shift + arrows resize.",
  "Сущность параметра": "Control entity",
  "Сценарий должен вернуть valid: true или valid: false": "The script must return valid: true or valid: false",
  "Текст": "Text",
  "Тема": "Theme",
  "Температура на ночной заставке": "Night screen temperature",
  "Температура света": "Colour temperature",
  "Термостат": "Thermostat",
  "Тихо": "Quiet",
  "Тревога": "Triggered",
  "Тёмная": "Dark",
  "Тёплый": "Warm",
  "Увеличить температуру": "Increase temperature",
  "Увлажнитель": "Humidifier",
  "Удалит временный APK и сохранит IP, название и адрес в настройках интеграции.": "Removes the temporary APK and saves the IP, name and URL in the integration settings.",
  "Удалить": "Delete",
  "Удалить дополнительный параметр": "Remove extra control",
  "Удалить параметр": "Remove control",
  "Удалить экран или меню": "Delete screen or menu",
  "Удалить элемент": "Delete element",
  "Удалить этот экран / меню": "Delete this screen / menu",
  "Укажите время в формате ЧЧ:ММ": "Enter time in HH:MM format",
  "Уменьшить температуру": "Decrease temperature",
  "Устанавливаю приложение. Дождитесь результата; закрытие страницы не прервёт начатую установку.": "Installing the app. Wait for the result; closing this page will not stop installation.",
  "Установить приложение и киоск": "Install app & kiosk",
  "Установленное приложение:": "Installed app:",
  "Устройство / показатель": "Device / sensor",
  "Устройство недоступно": "Device is unavailable",
  "Файл слишком большой": "File is too large",
  "Фон": "Background",
  "Фон меню": "Menu background",
  "Фон экрана": "Screen background",
  "Холодный": "Cool",
  "Цвет": "Colour",
  "Цвет RGB": "RGB colour",
  "Цвет значка": "Icon colour",
  "Цвет света": "Light colour",
  "Цвет текста": "Text colour",
  "Целевая влажность": "Target humidity",
  "Цель": "Target",
  "Цифровая клавиатура": "Keypad",
  "Часовой пояс": "Time zone",
  "Часы": "Clock",
  "Что изменит установка": "What installation changes",
  "Что показывать в параметрах": "Controls to show",
  "Шаблон применён. Выберите устройства справа и датчик ночной заставки в настройках экрана.": "Template applied. Choose entities on the right and the night temperature sensor in screen settings.",
  "Шаблоны": "Templates",
  "Шаг": "Step",
  "Ширина": "Width",
  "Ширина, px": "Width, px",
  "Экран": "Screen",
  "Экраны и меню": "Screens and menus",
  "Экраны панели": "Panel screens",
  "Элементы на экране": "Screen elements",
  "Это выделенная Android-панель с включённой отладкой по сети. Если Android попросит разрешить подключение, подтвердите его на самой панели. Режим Wireless debugging с кодом сопряжения пока не поддерживается.": "Use a dedicated Android panel with network debugging enabled. Approve the debugging prompt on the device if asked. Wireless debugging with a pairing code is not supported yet.",
  "Это меню": "This menu",
  "Этот экран": "This screen",
  "Яркость": "Brightness",
  "Яркость панели, %": "Panel brightness, %",
  "Яркость применяется в приложении киоска на панели. Автоматическая регулировка по датчику пока недоступна.": "Brightness is applied by the kiosk app. Automatic brightness using a light sensor is not available yet.",
  "включён": "on",
  "выключен": "off",
  "закрыто": "closed",
  "не назначен": "not set",
  "нет": "none",
  "нет данных": "no data",
  "нет связи": "no connection",
  "открыто": "open",
  "проверьте интеграцию и связь с HA": "check the integration and HA connection",
  "← Отменить": "← Undo",
  "↑ Слой": "↑ Layer",
  "↓ Слой": "↓ Layer",
  "↶ Отменить": "↶ Undo",
  "↷ Повторить": "↷ Redo",
  "⇄ Поменять ширину и высоту": "⇄ Swap width and height",
  "Язык интерфейса": "Interface language",
  "Как в Home Assistant": "Follow Home Assistant",
  "Изменить язык интерфейса": "Change interface language",
  "Язык применяется ко всем экранам и меню этой панели. Имена из HA и свои подписи сохраняются.": "The language applies to all screens and menus on this panel. HA names and custom captions stay unchanged.",
  "с": "s",
  "мин": "min",
  "Нужен локальный IP панели, не адрес Интернета или самого HA.": "Use the panel's local IP, not an Internet address or HA's own address.",
  "Порт ADB должен быть числом от 1 до 65535.": "The ADB port must be a number from 1 to 65535.",
  "Укажите полный адрес дашборда HA.": "Enter the full HA dashboard URL.",
  "Нужен http:// или https:// адрес без логина, пароля и токенов.": "Use an http:// or https:// URL without a username, password or tokens.",
  "APK в интеграции повреждён. Переустановите интеграцию из репозитория.": "The bundled APK is damaged. Reinstall the integration from its repository.",
  "APK скопирован во временный каталог панели": "APK copied to the panel's temporary directory",
  "Приложение установлено с сохранением его данных": "App installed while keeping its data",
  "Адрес дашборда передан приложению; PIN не передавался": "Dashboard URL sent to the app; no PIN was sent",
  "Команда запуска приложения выполнена": "App launch command completed",
  "Укажите IP-адрес панели в локальной сети.": "Enter the panel's local network IP address.",
  "Подтвердите разрешение отладки на экране Android и повторите проверку.": "Approve debugging on Android and check the connection again.",
  "Устройство не сообщило версию Android SDK.": "The device did not report its Android SDK version.",
  "По этому IP теперь другое устройство. Повторите проверку.": "A different device is at this IP now. Check the connection again.",
  "Для приложения нужен Android 8 или новее.": "The app requires Android 8 or later.",
  "У устройства уже есть другой владелец. Мастер его не меняет.": "The device already has another owner. The wizard does not change it.",
  "Установленная копия подписана другим ключом. Данные не удалялись; автоматической замены нет.": "The installed app uses a different signing key. No data was removed; automatic replacement is disabled.",
  "Приложение назначено владельцем выделенного устройства": "App set as the dedicated device owner",
  "APK установлен, но Android не подтвердил сохранение адреса. Настройте адрес на панели или повторите проверку.": "The APK is installed, but Android did not confirm the URL was saved. Set the URL on the panel or check again.",
  "Приложение установлено и настроено, но Android не разрешил его запуск. Откройте «Дом · панель» на устройстве.": "The app is installed and configured, but Android blocked its launch. Open the panel app on the device.",
  "Связь с Android прервалась. Выполненные шаги показаны ниже; повторите проверку перед новой попыткой.": "The Android connection was lost. Completed steps appear below; check the connection before trying again.",
  "Некорректное название панели или режим киоска.": "Invalid panel name or kiosk setting.",
  "На панели более новая версия. Понижение версии отключено.": "A newer version is installed on the panel. Downgrades are disabled.",
  "Android отклонил установку APK. Проверьте ограничения установки на панели.": "Android rejected the APK installation. Check installation restrictions on the panel.",
  "Приложение установлено, но Android не разрешил назначить владельца. Мастер не удаляет аккаунты и не сбрасывает устройство.": "The app is installed, but Android blocked device owner setup. The wizard does not remove accounts or reset the device.",
  "Приложение уже является владельцем устройства": "The app is already the device owner",
  "Не удалось подключиться к ADB. Проверьте IP, порт, отладку по сети и доступ панели из HA.": "Could not connect to ADB. Check the IP, port, network debugging and panel access from HA.",
  "Android не сообщил серийный номер. Автоматическая установка отключена, чтобы не перепутать устройства.": "Android did not report a serial number. Automatic installation is disabled to avoid targeting the wrong device.",
  "Сначала проверьте эту панель. Проверка действительна пять минут.": "Check this panel first. The check is valid for five minutes.",
  "Приложение установлено, но список панелей не удалось сохранить в HA. Повторная установка не требуется.": "The app is installed, but HA could not save the panel list. No reinstallation is needed.",
  "Подтвердите отладку на экране Android и повторите проверку.": "Approve debugging on Android and check the connection again.",
  "Настройка Android-панелей доступна только администратору HA.": "Only a HA administrator can set up Android panels.",
  "Сначала добавьте интеграцию Home Panel в «Устройства и службы».": "First add the Home Panel integration under Devices & services.",
  "Неизвестные поля или действие запроса.": "Unknown request fields or action.",
  "Операция не завершена. Проверьте доступность Android и журнал HA.": "The operation did not complete. Check Android connectivity and the HA log.",
  "Привязка к сетке": "Snap to grid",
  "Привязка к объектам": "Snap to objects",
  "Направляющие": "Guides",
  "Alt — временно без привязок": "Hold Alt to temporarily disable snapping",
  "Центр панели": "Panel centre",
  "Край панели": "Panel edge",
  "Центр: {0}": "Centre: {0}",
  "Край: {0}": "Edge: {0}",
  "Центрировать на панели": "Centre on panel",
  "По горизонтали": "Horizontally",
  "По вертикали": "Vertically",
  "По обеим осям": "Both axes",
  "Перетаскивайте элементы. Тяните за углы или стороны.": "Drag elements. Resize using corners or sides."
};
  const SUPPORTED_LANGUAGES=['ru','en'];
  const RU_MESSAGES=Object.fromEntries(Object.entries(EN_MESSAGES).map(([ru,en])=>[en,ru]));
  function languageFor(config={},hass){
    if(SUPPORTED_LANGUAGES.includes(config?.language))return config.language;
    const preferred=hass?.language||hass?.locale?.language||navigator.language||'en';
    return String(preferred).toLowerCase().startsWith('ru')?'ru':'en';
  }
  const localeFor = (config,hass) => languageFor(config,hass)==='ru'?'ru-RU':'en-GB';
  function tr(config,hass,key,values={}){
    const source=String(key??''),parts=source.match(/^(\s*)([\s\S]*?)(\s*)$/),message=parts[2];
    const result=parts[1]+(languageFor(config,hass)==='en'?(EN_MESSAGES[message]||message):(RU_MESSAGES[message]||message))+parts[3];
    return result.replace(/\{(\d+|[a-z_]+)\}/g,(token,name)=>Object.hasOwn(values,name)?String(values[name]):token);
  }
  const NUMBER_FORMATTERS=new Map();
  function formatNumber(value,digits=0,config={},hass){
    if(value==null||!Number.isFinite(Number(value)))return '—';
    const locale=localeFor(config,hass),key=locale+':'+digits;
    if(!NUMBER_FORMATTERS.has(key))NUMBER_FORMATTERS.set(key,new Intl.NumberFormat(locale,{useGrouping:false,minimumFractionDigits:digits,maximumFractionDigits:digits}));
    return NUMBER_FORMATTERS.get(key).format(Number(value));
  }
  function ownedHtml(source,t){
    const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const text=value=>value.replace(/^(\s*)([\s\S]*?)(\s*)$/,(_,a,b,c)=>a+escape(t(b))+c);
    return source.replace(/(^|>)([^<>]+)(?=<|$)/g,(_,start,value)=>start+text(value)).replace(/(aria-label|title|placeholder|alt)=(["'])(.*?)\2/g,(_,name,quote,value)=>name+'='+quote+text(value)+quote);
  }

    // Layout coordinates use the configured canvas size; old cards default to 480×480.
  const clone = value => JSON.parse(JSON.stringify(value));
  const esc = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const finite = (value,fallback) => Number.isFinite(Number(value)) ? Number(value) : fallback;
  const clamp = (n,a,b) => Math.max(a,Math.min(b,n));
  const color = (s,fallback) => /^#[0-9a-f]{3,8}$/i.test(s||'') ? s : fallback;
  const MAX_WIDGETS=40, MAX_LAYOUT_BYTES=2*1024*1024;
  const isNumber=value=>(typeof value==='number'||typeof value==='string'&&value.trim()!=='')&&Number.isFinite(Number(value));
  const oneShot=id=>/^(button|input_button|scene|script)\./.test(id||'');
  const actionable=(id,s)=>isValid(s)||!!(oneShot(id)&&s?.state==='unknown');
  const setpoint=s=>isValid(s)&&isNumber(s.attributes?.temperature)?Number(s.attributes.temperature):null;
  const panelBrightness=(c,night)=>{const value=night?c.night_brightness:c.day_brightness;return clamp(isNumber(value)?Number(value):night?4.5:40,3.5,90);};
  function indicatorState(w,s,hass,t){
    const value=s.state, domain=w.entity?.split('.')[0],device=s.attributes?.device_class;
    if(domain==='alarm_control_panel')return Object.hasOwn(ALARM_NAMES,value)?t(ALARM_NAMES[value]):value;
    if(['on','off'].includes(value)){
      const on=value==='on';
      if(domain==='binary_sensor'&&['door','garage_door','window','opening'].includes(device))return t(on?'Открыто':'Закрыто');
      if(['light','switch','input_boolean','fan','humidifier'].includes(domain))return t(on?'Включён':'Выключен');
    }
    if(domain==='cover'&&['open','closed'].includes(value))return t(value==='open'?'Открыто':'Закрыто');
    if(hass?.formatEntityState&&['binary_sensor','climate','lock','cover','person','device_tracker','media_player'].includes(domain)){
      try{return hass.formatEntityState(s)||value;}catch(_){}
    }
    return value;
  }
  const panelSize = (c={}) => ({width:clamp(Math.round(finite(c.panel_width,480)),240,4096),height:clamp(Math.round(finite(c.panel_height,480)),240,4096)});
  const DESIGNS={calm:'Спокойный',minimal:'Минимализм',contrast:'Контрастный'};
  const PALETTES={
    calm:{dark:['#101418','#1c2228','#f1f3f5','#a2adb6','#f4b679','#3d2b1d'],light:['#f5f2ed','#ffffff','#28231e','#665e54','#955019','#f6e5d1']},
    minimal:{dark:['#141619','#202327','#f4f5f6','#adb3bb','#bdc8d5','#343d49'],light:['#f4f5f7','#ffffff','#20252c','#59636f','#38556e','#e0e9ef']},
    contrast:{dark:['#000000','#141414','#ffffff','#d2d2d2','#80e7ff','#003f50'],light:['#ffffff','#edf0f3','#101010','#414141','#004e74','#d0ecff']}
  };
  function palette(c={}){
    const t=(key,values)=>tr(c,null,key,values);const [bg,surface,text,muted,accent,active]=PALETTES[c.design||'calm']?.[c.theme||'dark']||PALETTES.calm.dark;const chosen=color(c.accent_color,accent);return {bg,surface,text,muted,accent:chosen,active:color(c.active_background,c.accent_color?mixHex(chosen,surface):active)};}
  const plainWidget = w => ['thermostat','header','text','clock','window','service_title','service_status','service_schedule'].includes(w.type);
  function styleWidget(w,c){
    const t=(key,values)=>tr(c,null,key,values);const p=palette(c);return {...w,background:plainWidget(w)?p.bg:p.surface,color:['service_status','service_schedule'].includes(w.type)?p.muted:p.text,icon_color:p.muted,radius:c.design==='contrast'?4:c.design==='minimal'?8:16};}
  function applyDesign(c,design,theme){
    const t=(key,values)=>tr(c,null,key,values);
    c.design=Object.hasOwn(DESIGNS,design)?design:'calm';c.theme=theme==='light'?'light':'dark';c.background=palette(c).bg;
    c.widgets=(c.widgets||[]).map(w=>styleWidget(w,c));
    for(const page of c.pages||[]){page.background=c.background;page.widgets=page.widgets.map(w=>styleWidget(w,c));}
    c.service_menu={...c.service_menu,background:c.background,widgets:serviceWidgets(c).map(w=>styleWidget(w,c))};
  }
  function resizePanel(c,width,height,scale=true){
    const t=(key,values)=>tr(c,null,key,values);
    const before=panelSize(c),next=panelSize({panel_width:width,panel_height:height}),sx=next.width/before.width,sy=next.height/before.height,k=Math.min(sx,sy);
    const resize=w=>{const n={...w};if(scale){for(const key of ['x','w'])n[key]=Math.round(w[key]*sx);for(const key of ['y','h'])n[key]=Math.round(w[key]*sy);for(const key of ['font_size','label_size','icon_size','radius'])if(w[key]!=null)n[key]=Math.round(w[key]*k*10)/10;}return normalizeWidget(n,0,{panel_width:next.width,panel_height:next.height});};
    const service=serviceWidgets(c);c.panel_width=next.width;c.panel_height=next.height;
    c.widgets=(c.widgets||[]).map(resize);for(const page of c.pages||[])page.widgets=page.widgets.map(resize);
    c.service_menu={...c.service_menu,widgets:service.map(resize)};
  }
  function fitBaseWidgets(list,c){
    const t=(key,values)=>tr(c,null,key,values);const size=panelSize(c),sx=size.width/480,sy=size.height/480,k=Math.min(sx,sy);return normalizeWidgets(list).map(w=>normalizeWidget({...w,x:Math.round(w.x*sx),y:Math.round(w.y*sy),w:Math.round(w.w*sx),h:Math.round(w.h*sy),font_size:w.font_size*k,label_size:w.label_size*k,icon_size:w.icon_size*k,radius:w.radius*k},0,c));}
  function themeStyle(el,c){
    const t=(key,values)=>tr(c,null,key,values);const p=palette(c),size=panelSize(c);for(const [name,value] of Object.entries({bg:p.bg,surface:p.surface,text:p.text,muted:p.muted,accent:p.accent,active:p.active,u:480/size.width+'cqi'}))el.style.setProperty('--'+name,value);el.dataset.design=c.design||'calm';el.style.colorScheme=c.theme==='light'?'light':'dark';applyVisualTheme(el,c,p);}
  const responsiveCss = css => css.replace(/(-?(?:\d*\.)?\d+)cqi/g,(_,n)=>`calc(${n} * var(--u,1cqi))`);
  // Keep buttons and focus alive when HA pushes a new state between pointerdown and click.
  function patchMarkup(container,html){
    const t=(key,values)=>tr({},null,key,values);
    if(container._markup===html)return;const template=document.createElement('template');template.innerHTML=html;
    function ownAttributes(node,source){if(node.nodeType!==1)return;node._renderAttrs=new Set([...source.attributes].map(a=>a.name));for(let i=0;i<source.childNodes.length;i++)if(node.childNodes[i])ownAttributes(node.childNodes[i],source.childNodes[i]);}
    function sync(parent,source){
      let cursor=parent.firstChild;
      for(const next of [...source.childNodes]){
        const key=next.nodeType===1&&(next.getAttribute('data-widget-id')||next.getAttribute('data-page-id')||next.getAttribute('data-control-id'));
        let current=cursor;
        if(key)current=[...parent.children].find(n=>(n.getAttribute('data-widget-id')||n.getAttribute('data-page-id')||n.getAttribute('data-control-id'))===key)||null;
        if(!current||current.nodeType!==next.nodeType||current.nodeName!==next.nodeName){const added=next.cloneNode(true);ownAttributes(added,next);parent.insertBefore(added,cursor);cursor=added.nextSibling;continue;}
        if(current!==cursor)parent.insertBefore(current,cursor);
        if(next.nodeType===1){
          for(const name of current._renderAttrs||[])if(!next.hasAttribute(name))current.removeAttribute(name);
          for(const a of [...next.attributes])if(current.getAttribute(a.name)!==a.value)current.setAttribute(a.name,a.value);
          current._renderAttrs=new Set([...next.attributes].map(a=>a.name));
          sync(current,next);
        }else if(current.nodeValue!==next.nodeValue)current.nodeValue=next.nodeValue;
        cursor=current.nextSibling;
      }
      while(cursor){const removed=cursor;cursor=cursor.nextSibling;removed.remove();}
    }
    sync(container,template.content);container._markup=html;
  }
  const TYPES = {header:'Заголовок комнаты',thermostat:'Термостат',sensor:'Показатель',light:'Свет',humidifier:'Увлажнитель',button:'Кнопка устройства',window:'Окно / дверь',text:'Текст',clock:'Часы',navigation:'Открыть экран / меню',alarm:'Сигнализация HA',keypad:'Цифровая клавиатура',settings:'Служебное меню',shape:'Подложка'};
  const ENTITY_WIDGET_TYPES=new Set(['thermostat','sensor','light','humidifier','button','window','alarm','keypad']);
  const entityLabel = (w,hass,c={}) => String(hass?.states?.[w.entity]?.attributes?.friendly_name||'').trim()||w.entity||tr(c,hass,TYPES[w.type]||'');
  const widgetLabel = (w,hass,c={}) => String(w.label??'').trim()||entityLabel(w,hass,c);
  const DEFAULT_ICONS={light:'mdi:lamp-outline',humidifier:'mdi:air-humidifier',settings:'mdi:cog-outline',window:'mdi:window-closed-variant',button:'mdi:power',navigation:'mdi:arrow-right',alarm:'mdi:shield-home-outline',keypad:'mdi:dialpad'};
  const SERVICE_TYPES={service_back:'Назад из меню',service_title:'Заголовок меню',service_lock:'Защита от детей',service_status:'Состояние киоска',service_schedule:'Ночное расписание',service_pin:'PIN и доступ',service_clock:'Показать ночные часы',service_exit:'Выход из киоска',service_links:'Ссылки меню'};
  Object.assign(TYPES,SERVICE_TYPES);
  Object.assign(DEFAULT_ICONS,{service_back:'mdi:arrow-left',service_lock:'mdi:shield-lock-outline',service_pin:'mdi:shield-key-outline',service_clock:'mdi:clock-outline',service_exit:'mdi:exit-to-app'});
  const REQUIRED_SERVICE_TYPES=['service_back','service_lock','service_pin','service_exit'];
  const widgetIcon = (name,extra='') => /^mdi:[a-z0-9-]+$/.test(name||'') ? `<ha-icon icon="${esc(name)}" ${extra}></ha-icon>` : '';
  function normalizeWidget(input,index=0,c={}) {
    const t=(key,values)=>tr(c,null,key,values);
    const type=Object.hasOwn(TYPES,input.type)?input.type:'sensor';
    const size=panelSize(c),w=clamp(finite(input.w,160),32,size.width),h=clamp(finite(input.h,64),32,size.height);
    return {...input,id:String(input.id||'widget_'+index).replace(/[^a-zA-Z0-9_-]/g,'_'),type,
      x:clamp(finite(input.x,16),0,size.width-w),y:clamp(finite(input.y,16),0,size.height-h),w,h,
      font_size:clamp(finite(input.font_size,type==='thermostat'?64:22),8,512),
      label_size:clamp(finite(input.label_size,13),8,192),icon_size:clamp(finite(input.icon_size,24),8,384),
      radius:clamp(finite(input.radius,16),0,320),background:color(input.background,type==='thermostat'||type==='header'||type==='text'||type==='clock'||type==='window'?'#101418':'#1c2228'),
      color:color(input.color,'#f1f3f5'),icon_color:color(input.icon_color,'#a2adb6'),icon:input.icon ?? DEFAULT_ICONS[type] ?? '',visible:input.visible!==false};
  }
  function normalizeWidgets(widgets,c={}) {
    const t=(key,values)=>tr(c,null,key,values);
    if(!Array.isArray(widgets)||widgets.length>MAX_WIDGETS)throw new Error(t("На экране может быть не более 40 элементов"));
    const ids=new Set();
    return widgets.map((w,i)=>{if(!w||typeof w!=='object'||Array.isArray(w))throw new Error(t("Неверный элемент макета"));const n=normalizeWidget(w,i,c);while(ids.has(n.id))n.id+='_'+i;ids.add(n.id);return n;});
  }
  function normalizePages(pages=[],c={}) {
    const t=(key,values)=>tr(c,null,key,values);
    if(!Array.isArray(pages)||pages.length>9)throw new Error(t("Можно добавить не более 9 экранов и меню"));
    const ids=new Set(['main','service']);return pages.map((p,i)=>{if(!p||typeof p!=='object')throw new Error(t("Неверный экран"));let id=String(p.id||'page_'+i).replace(/[^a-zA-Z0-9_-]/g,'_');while(ids.has(id))id+='_'+i;ids.add(id);return {...p,id,title:String(p.title||t("Экран ")+(i+2)).slice(0,80),kind:p.kind==='menu'?'menu':'page',widgets:splitHeaderWidgets(p.widgets||[],c)};});
  }
  function splitHeaderWidgets(widgets,c={}){
    const t=(key,values)=>tr(c,null,key,values);
    const list=normalizeWidgets(widgets,c),ids=new Set(list.map(w=>w.id)),out=[];
    for(const original of list){const w={...original};if(w.type==='header'&&w.show_settings!==false){let id=w.id+'_settings';while(ids.has(id))id+='_gear';ids.add(id);const size=Math.min(44,w.h,Math.max(32,w.w/3)),gear=normalizeWidget({id,type:'settings',x:w.x+w.w-size,y:w.y,w:size,h:w.h,label:'',icon_size:w.icon_size,background:'#1c2228',radius:12,visible:w.visible},0,c);w.w=Math.max(32,w.w-size-8);w.show_settings=false;out.push(w,gear);}else out.push(w);}if(out.length>MAX_WIDGETS)throw new Error(t("На экране может быть не более 40 элементов"));return out;
  }
  function initialServiceWidgets(c){
    const t=(key,values)=>tr(c,null,key,values);
    const menu=c.service_menu||{},links=linkedPages(c).length>0;
    return fitBaseWidgets([
      {id:'service_back',type:'service_back',x:16,y:16,w:44,h:44,label:'',radius:12},
      {id:'service_title',type:'service_title',x:72,y:16,w:392,h:44,label:menu.title||'',font_size:18,background:'#101418'},
      {id:'service_lock',type:'service_lock',x:16,y:links?88:96,w:448,h:56,label:'',font_size:16},
      {id:'service_status',type:'service_status',x:16,y:links?152:160,w:448,h:32,font_size:13,background:'#101418',color:'#a2adb6'},
      {id:'service_schedule',type:'service_schedule',x:16,y:links?192:208,w:448,h:links?40:48,font_size:14,background:'#101418',color:'#a2adb6'},
      {id:'service_pin',type:'service_pin',x:96,y:links?240:272,w:288,h:48,label:'',font_size:16},
      {id:'service_clock',type:'service_clock',x:96,y:links?296:328,w:288,h:48,label:'',font_size:16,visible:menu.show_clock_preview!==false},
      {id:'service_exit',type:'service_exit',x:96,y:links?352:392,w:288,h:48,label:'',font_size:16},
      ...(links?[{id:'service_links',type:'service_links',x:16,y:416,w:448,h:48,font_size:15}]:[])
    ],c);
  }
  const linkedPages=c=>(c.service_menu?.links||[]).map(id=>c.pages?.find(p=>p.id===id)).filter(Boolean);
  function arrangeLinks(c,list){
    const links=list.filter(w=>w.type==='service_links'&&w.visible);
    if(!links.length||!linkedPages(c).length)return true;
    return links.every(link=>placeLinks(c,list,link));
  }
  function placeLinks(c,list,link){
    const others=list.filter(w=>w!==link&&w.visible&&w.type!=='shape');
    const separate=(p,w)=>p.x>=w.x+w.w||p.x+p.w<=w.x||p.y>=w.y+w.h||p.y+p.h<=w.y;
    const free=p=>others.every(w=>separate(p,w));
    if(free(link))return true;
    const previous=initialServiceWidgets({...c,service_menu:{...c.service_menu,links:[]}});
    const same=(a,b)=>a&&b&&['x','y','w','h'].every(k=>a[k]===b[k]);
    // Only reflow a standard layout. Preserve labels, colours and custom geometry.
    if(others.every(w=>same(w,previous.find(p=>p.type===w.type)))){
      const next=initialServiceWidgets(c);
      if(next.every(w=>next.every(o=>o===w||separate(w,o)))){
        for(const item of [...others,link]){
          const {x,y,w,h}=next.find(p=>p.type===item.type);Object.assign(item,{x,y,w,h});
        }
        return true;
      }
    }
    const {width,height}=panelSize(c);
    // Inspect edges of existing items instead of scanning each pixel of a 4K panel.
    const xs=[link.x,16,0,...others.map(w=>w.x+w.w+4)],ys=[link.y,...others.map(w=>w.y+w.h+4).sort((a,b)=>b-a),0];
    for(const w of new Set([link.w,Math.min(link.w,width*.56),Math.min(link.w,144)])){
      for(const h of new Set([link.h,Math.min(link.h,48),Math.min(link.h,40)])){
        for(const y of ys)for(const x of xs)if(x+w<=width&&y+h<=height&&free({x,y,w,h})){
          Object.assign(link,{x,y,w,h});return true;
        }
      }
    }
    return false;
  }
  function serviceWidgets(c){
    const t=(key,values)=>tr(c,null,key,values);
    const defaults=initialServiceWidgets(c),list=c.service_menu?.widgets?normalizeWidgets(c.service_menu.widgets,c):defaults;
    const missing=REQUIRED_SERVICE_TYPES.filter(type=>!list.some(w=>w.type===type));if(list.length+missing.length>MAX_WIDGETS)throw new Error(t("Оставьте место для кнопок возврата, защиты и выхода"));
    for(const type of REQUIRED_SERVICE_TYPES){const found=list.find(w=>w.type===type);if(found)found.visible=true;else{const added={...defaults.find(w=>w.type===type)};while(list.some(w=>w.id===added.id))added.id+='_system';if(type==='service_pin'){const free=p=>!list.some(w=>w.visible&&w.type!=='shape'&&p.x<w.x+w.w&&p.x+p.w>w.x&&p.y<w.y+w.h&&p.y+p.h>w.y);if(!free(added)){find:for(let y=64;y+added.h<=panelSize(c).height;y+=8)for(let x=16;x+added.w<=panelSize(c).width;x+=8){const candidate={...added,x,y};if(free(candidate)){Object.assign(added,candidate);break find;}}}}list.push(added);}}
    if(!arrangeLinks(c,list))for(const item of list)if(item.visible&&item.type==='service_links'&&!placeLinks(c,list,item))item.visible=false;
    return list;
  }
  const ALARM_NAMES={disarmed:'Снята с охраны',armed_home:'Охрана: дома',armed_away:'Охрана: никого нет',armed_night:'Ночная охрана',armed_vacation:'Охрана: отпуск',armed_custom_bypass:'Особая охрана',arming:'Постановка на охрану',pending:'Ожидание',triggered:'Тревога',disarming:'Снятие с охраны'};
  const INDICATOR_FONT_CACHE=new Map();let indicatorMeasureContext;
  function indicatorTextSize(w,text){
    const key=JSON.stringify([text,w.w,w.h,w.font_size,w.label_size,w.icon,w.icon_size]);if(INDICATOR_FONT_CACHE.has(key))return INDICATOR_FONT_CACHE.get(key);
    // Grid padding and gap in logical pixels, matching the 480-wide reference layout.
    const padX=1.7*4.8,padY=1.3*4.8,gap=1.2*4.8;
    const width=Math.max(1,w.w-2*padX),height=Math.max(8,w.h-2*padY-gap-Math.max(w.label_size*1.2,w.icon?w.icon_size:0));
    try{indicatorMeasureContext=indicatorMeasureContext||document.createElement('canvas').getContext('2d');}catch(_){}
    let result=8;
    for(let size=Math.min(w.font_size,height/1.15);size>=8;size-=.5){
      if(indicatorMeasureContext)indicatorMeasureContext.font=`500 ${size}px system-ui,sans-serif`;
      const measure=s=>indicatorMeasureContext?indicatorMeasureContext.measureText(s).width:s.length*size*.65;
      let lines=1,line=0;const space=measure(' ');
      for(const word of String(text).split(/\s+/)){const length=measure(word);if(length>width){if(line){lines++;line=0;}lines+=Math.ceil(length/width)-1;line=length%width||width;}else if(line&&line+space+length>width){lines++;line=length;}else line+=(line?space:0)+length;}
      if(lines*size*1.15<=height){result=size;break;}
    }
    if(INDICATOR_FONT_CACHE.size>=512)INDICATOR_FONT_CACHE.clear();INDICATOR_FONT_CACHE.set(key,result);return result;
  }
  const ALARM_ACTIONS={alarm_disarm:{title:'Снять с охраны',state:'disarmed'},alarm_arm_home:{title:'Охрана: дома',state:'armed_home'},alarm_arm_away:{title:'Охрана: никого нет',state:'armed_away'},alarm_arm_night:{title:'Ночная охрана',state:'armed_night'},alarm_arm_vacation:{title:'Охрана: отпуск',state:'armed_vacation'},alarm_arm_custom_bypass:{title:'Особая охрана',state:'armed_custom_bypass'}};
  function initialWidgets(c) {
    const t=(key,values)=>tr(c,null,key,values);
    return fitBaseWidgets([
      {id:'header',type:'header',x:16,y:16,w:396,h:40,label:c.room||t("Комната"),font_size:22,show_settings:false},
      {id:'settings',type:'settings',x:420,y:16,w:44,h:40,label:'',icon_size:24,radius:12},
      {id:'climate',type:'thermostat',x:16,y:64,w:448,h:176,entity:c.heating,temperature_entity:c.temperature,label:'',font_size:64},
      {id:'humidity',type:'sensor',x:16,y:248,w:144,h:64,entity:c.humidity,label:'',font_size:24},
      {id:'co2',type:'sensor',x:168,y:248,w:144,h:64,entity:c.co2,label:'',font_size:24},
      {id:'voc',type:'sensor',x:320,y:248,w:144,h:64,entity:c.voc,label:'',font_size:24},
      {id:'nightlight',type:'light',x:16,y:320,w:448,h:56,entity:c.nightlight,label:'',font_size:16},
      {id:'humidifier',type:'humidifier',x:16,y:384,w:448,h:56,entity:c.humidifier,label:'',font_size:16},
      {id:'window',type:'window',x:264,y:448,w:200,h:32,entity:c.window,label:'',font_size:12,icon_size:16},
      {id:'heat',type:'button',x:16,y:448,w:128,h:32,entity:c.heating,label:'',font_size:12,icon_size:18,icon:'mdi:fire'}
    ],c);
  }
  const MODE_NAMES={Auto:'Авто',Low:'Тихо',Mid:'Средний',High:'Макс.'};
  function nightSwitchMarkup(c,t,icon){
    const state=c._native||{},enabled=state.nightScreenSupported===true;
    const help=enabled?t("{0}–{1} · Через {2} с без касаний",{0:c.night_start||'00:00',1:c.night_end||'08:00',2:c.idle_seconds||60})
      :!window.HmiKiosk?t("Включается на самой панели")
      :state.nightScreenSupported===false?t("Отключение недоступно на этой панели"):t("Обновите киоск до 1.4.0");
    const name=t("Гасить экран вместо часов");
    return `<button class="gw-fill gw-lock gw-night" data-action="service_night" role="switch" aria-label="${esc(name)}" aria-checked="${enabled&&state.nightScreenOff===true}" ${enabled?'':'disabled'}>
      <span class="gw-leading-icon">${icon||widgetIcon('mdi:weather-night')}</span>
      <span class="gw-name">${esc(name)}<small>${esc(help)}</small></span><span class="gw-toggle"></span></button>`;
  }
  function widgetMarkup(w,hass,c) {
    const t=(key,values)=>tr(c,hass,key,values);
    const state=hass?.states?.[w.entity], a=state?.attributes||{}, valid=isValid(state), on=oneShot(w.entity)?!!c._completed?.has(w.entity):valid&&!['off','closed','idle'].includes(state.state);
    let band=null;
    const label=widgetLabel(w,hass,c), ico=widgetIcon(w.icon);
    const leadingIco=ico?`<span class="gw-leading-icon">${ico}</span>`:'';
    const name=`<span class="gw-name">${esc(label)}</span>`, power=`<button data-action="toggle" class="gw-power" aria-label="${esc(label)}${esc(t(": включить / выключить"))}" aria-pressed="${on}" ${valid?'':'disabled'}>${widgetIcon('mdi:power')}</button>`;
    const num=(v,d=0)=>formatNumber(v,d,c,hass);
    let body='';
    if(w.type==='header')body=`${ico}<div class="gw-title"><strong>${esc(label)}</strong><small>${esc(w.subtitle??t("Климат и комфорт"))}</small></div>`;
    else if(w.type==='settings')body=`<button class="gw-fill" data-action="settings" aria-label="${esc(t("Служебное меню"))}">${ico}${w.label?name:''}</button>`;
    else if(w.type==='service_back'||w.type==='service_clock'||w.type==='service_exit')body=`<button class="gw-fill" data-action="${w.type}" aria-label="${esc(widgetLabel(w,hass,c))}">${w.type==='service_back'?ico:leadingIco}${w.type==='service_back'&&!w.label?'':name}</button>`;
    else if(w.type==='service_title')body=`${ico}<strong class="gw-text">${esc(w.label||c.service_menu?.title||t("Служебное меню"))}</strong>`;
    else if(w.type==='service_status')body=`${ico}<span class="gw-text">${esc(c._native?.owner?(c._native.locked?t("Выход и настройки защищены PIN"):t("Защита выключена")):t("Защита управляется на самой панели"))}</span>`;
    else if(w.type==='service_schedule'&&w.visible&&c.allow_night_screen_off===true&&c._serviceMenu)body=nightSwitchMarkup(c,t,ico);
    else if(w.type==='service_schedule')body=`${ico}<span class="gw-text">${esc(t("Ночные часы: {0}–{1}\nПосле {2} с без касаний",{0:c.night_start||'00:00',1:c.night_end||'08:00',2:c.idle_seconds||60}))}</span>`;
    else if(w.type==='service_lock')body=`<button class="gw-fill gw-lock" data-action="service_lock" role="switch" aria-checked="${!!c._native?.locked}" ${c._native?.owner?'':'disabled'}>${leadingIco}${name}<span class="gw-toggle"></span></button>`;
    else if(w.type==='service_pin'){const seconds=Number(c._native?.pinGraceSeconds)||0,grace=seconds>0?formatNumber(seconds<60?seconds:seconds/60,0,c,hass)+' '+t(seconds<60?'с':'мин'):t("Запрашивать каждый раз");body=`<button class="gw-fill gw-security" data-action="service_pin" ${c._native?.pinUiVersion>=2?'':'disabled'}>${leadingIco}<span>${name}<small>${esc(c._native?.pinUiVersion>=2?(seconds>0?t("Не запрашивать: "):'')+grace:t("Настраивается на самой панели"))}</small></span></button>`;}
    else if(w.type==='service_links'){const links=linkedPages(c);if(!links.length&&!c._editing)return '';body=`<div class="gw-links">${links.map(p=>`<button data-action="service_link" data-target="${esc(p.id)}">${ico}${esc(p.title)}</button>`).join('')}</div>`;}
    else if(w.type==='navigation')body=`<button class="gw-fill" data-action="navigate">${leadingIco}${name}</button>`;
    else if(w.type==='alarm'||w.type==='keypad')body=`<button class="gw-fill gw-security" data-action="${w.type}" ${c._offline||w.type==='alarm'&&!valid?'disabled':''}>${leadingIco}<span>${name}<small>${esc(w.type==='alarm'?(valid?(ALARM_NAMES[state.state]?t(ALARM_NAMES[state.state]):state.state):w.entity?t("Недоступно"):t("Выберите сигнализацию")):t("Ввести код"))}</small></span></button>`;
    else if(w.type==='thermostat'){
      const temp=w.temperature_entity?hass?.states?.[w.temperature_entity]:null;
      const current=w.temperature_entity?(isValid(temp)?temp.state:null):valid?a.current_temperature:null;
      const target=setpoint(state),pending=target==null?null:c._targets?.get(w.entity),enabled=target!=null;
      const range=valid&&!enabled&&isNumber(a.target_temp_low)&&isNumber(a.target_temp_high);
      const targetText=enabled?num(pending?.value??target,1)+'°':range?num(a.target_temp_low,1)+'–'+num(a.target_temp_high,1)+'°':'—';
      const temperatureUnit=temp?.attributes?.unit_of_measurement||a.unit_of_measurement||hass?.config?.unit_system?.temperature||'°C';
      body=`<small>${esc(label)}</small><strong class="gw-value">${isNumber(current)?num(current,1):'—'}<sup>${esc(temperatureUnit)}</sup></strong><div class="gw-adjust"><button data-action="step" data-direction="-1" aria-label="${esc(t("Уменьшить температуру"))}" ${enabled?'':'disabled'}>${widgetIcon('mdi:minus')}</button><span><small>${esc(!valid?t("Недоступно"):pending?t('Ожидание'):range?t('Диапазон'):t("Желаемая"))}</small><b aria-busy="${!!pending}">${targetText}</b></span><button data-action="step" data-direction="1" aria-label="${esc(t("Увеличить температуру"))}" ${enabled?'':'disabled'}>${widgetIcon('mdi:plus')}</button></div>`;
    }else if(w.type==='sensor'){
      const sample=c._editing&&Number.isFinite(c._thresholdTest)?c._thresholdTest:null;
      const n=sample??(valid?thresholdNumber(state.state):null),numeric=n!==null,alarm=w.entity?.startsWith('alarm_control_panel.');
      const value=numeric?num(n,clamp(finite(w.decimals,0),0,3)):valid?indicatorState(w,state,hass,t)||'—':alarm?t('Недоступно'):'—';
      band=indicatorThreshold(w,n);
      const text=!numeric&&value!=='—',textStyle=text?`font-size:${indicatorTextSize(w,value)/(panelSize(c).width/100)}cqi`:'';
      body=`${rangeTitle(ico,label,band)}<strong class="gw-value${text?' gw-state-value':''}" ${text?`style="${textStyle}" title="${esc(value)}"`:''}>${esc(value)}${numeric?`<em>${esc(w.unit||a.unit_of_measurement||'')}</em>`:''}</strong>`;
    }else if(w.type==='light'||w.type==='humidifier'){
      const tap=(part,content,cls)=>{const action=deviceAction(w,part);return action==='none'?`<span class="${cls} gw-static">${content}</span>`:`<button class="${cls}" data-action="${action}" aria-label="${esc(label+': '+DEVICE_ACTIONS[action])}" ${c._offline||action==='toggle'&&!valid?'disabled':''}>${content}</button>`;};
      body=(ico?tap('icon',ico,'gw-device-icon'):'')+tap('tap',`<span>${name}<small>${valid?(w.type==='humidifier'?(a.water_level!=null&&Number.isFinite(Number(a.water_level))?t("Вода ")+esc(a.water_level)+'%':on?t("Включён"):t("Выключен")):on?t("Включён"):t("Выключен")):t("Недоступен")}</small></span>`,'gw-device-label');
      const mode=w.type==='humidifier'&&w.show_mode!==false&&selectedDeviceControls(w,hass,true,c)[0];
      if(mode)body+=`<button class="gw-mode" data-action="modes" ${valid?'':'disabled'}><span class="gw-mode-label">${esc(valid&&mode.value?modeLabel(mode.value,c,hass):t('Режим'))}</span>${widgetIcon('mdi:chevron-down')}</button>`;
      if(w.show_power!==false)body+=power;
    }else if(w.type==='button')body=`<button class="gw-fill" data-action="toggle" aria-pressed="${on}" ${actionable(w.entity,state)?'':'disabled'}>${leadingIco}${name}</button>`;
    else if(w.type==='window')body=`${ico}<span>${esc(label)}: ${valid?(state.state==='on'?t("открыто"):t("закрыто")):t("нет данных")}</span>`;
    else if(w.type==='clock')body=`<strong class="gw-value">${esc(new Intl.DateTimeFormat(localeFor(c,hass),{timeZone:timezoneFor(c,hass),hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date()))}</strong>${w.show_date===false?'':`<small>${esc(new Intl.DateTimeFormat(localeFor(c,hass),{timeZone:timezoneFor(c,hass),day:'numeric',month:'long'}).format(new Date()))}</small>`}`;
    else if(w.type==='text')body=`${ico}<span class="gw-text">${esc(w.text??w.label??t("Ваш текст"))}</span>`;
    const size=panelSize(c),unit=size.width/100;
    let style=`left:${100*w.x/size.width}%;top:${100*w.y/size.height}%;width:${100*w.w/size.width}%;height:${100*w.h/size.height}%;--wf:${w.font_size/unit}cqi;--wl:${w.label_size/unit}cqi;--wi:${w.icon_size/unit}cqi;--wr:${w.radius/unit}cqi;--wb:${w.background};--wc:${w.color};--wic:${w.icon_color};${widgetVisualStyle(w,c)}`;
    if(band)style+=`;${band.style};--range-icon-limit:${Math.max(8,w.h-w.font_size*1.1-19)/unit}cqi`;
    return `<div class="grid-widget gw-${w.type}${w.visible?'':' gw-hidden'}" style="${style}" data-widget-id="${esc(w.id)}"${band?` data-range="${band.index}"`:''}><div class="gw-content">${body}</div></div>`;
  }
  const GRID_CSS=responsiveCss(`
    .legacy-main{display:contents}.grid-mode{display:block!important;padding:0!important}.grid-mode>.legacy-main{display:none}.free-grid{position:absolute;inset:0;container-type:inline-size;overflow:hidden;background:var(--bg,#101418);color:#f1f3f5;font-family:system-ui,sans-serif;line-height:1.2;font-variant-numeric:tabular-nums;touch-action:pan-y}.gw-security>span{display:flex;flex-direction:column;gap:1cqi;text-align:left}.gw-lock{justify-content:flex-start!important}.gw-lock .gw-name{flex:1;text-align:left}.gw-toggle{flex-shrink:0;display:block;width:10cqi;height:5.8cqi;background:#495766;border-radius:4cqi;padding:.6cqi;box-sizing:border-box}.gw-toggle:after{content:'';display:block;width:4.6cqi;height:4.6cqi;border-radius:50%;background:#f1f3f5}.gw-lock[aria-checked=true] .gw-toggle{background:#f4b679}.gw-lock[aria-checked=true] .gw-toggle:after{transform:translateX(4.2cqi);background:#101418}.gw-links{height:100%;width:100%;overflow:auto;display:flex;flex-direction:column;gap:1cqi}.gw-links button{min-height:8cqi!important}
    .grid-widget{position:absolute;color:var(--wc);font-size:var(--wf);border-radius:var(--wr);background:var(--wb);overflow:hidden;box-sizing:border-box}.gw-hidden{display:none}.gw-content{display:flex;align-items:center;justify-content:center;gap:1.7cqi;height:100%;width:100%;min-width:0;box-sizing:border-box;padding:1.3cqi 1.7cqi}.grid-widget button{display:inline-flex;align-items:center;justify-content:center;gap:1.7cqi;flex-shrink:0;min-height:0;margin:0;border:0;border-radius:2.5cqi;padding:1.7cqi;background:#101418;color:inherit;font:inherit;cursor:pointer}.grid-widget button:disabled{opacity:.4}.grid-widget button[aria-pressed=true]{background:#3d2b1d;color:#f4b679}.grid-widget ha-icon{--mdc-icon-size:var(--wi);color:var(--wic);flex-shrink:0}.grid-widget button[aria-pressed=true] ha-icon{color:inherit}.grid-widget strong{font-size:inherit;font-weight:500}.grid-widget small{font-size:var(--wl);color:#a2adb6;display:flex;align-items:center;gap:1cqi}.grid-widget .gw-value{font-size:var(--wf);line-height:1.1;white-space:nowrap}.grid-widget em{font-size:var(--wl);font-style:normal;margin-left:.8cqi;color:#a2adb6}.grid-widget sup{font-size:.38em;vertical-align:top;position:relative;top:.25em;margin-left:.4cqi}.grid-widget .gw-fill{width:100%;height:100%;background:none;padding:0}.gw-header .gw-content{justify-content:space-between}.gw-title{min-width:0;display:flex;flex-direction:column;gap:1cqi}.gw-title strong{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.gw-thermostat .gw-content,.gw-sensor .gw-content,.gw-clock .gw-content{flex-direction:column;gap:1.2cqi}.gw-adjust{display:flex;align-items:center;justify-content:center;gap:6cqi;font-size:5.6cqi}.gw-adjust button{width:12cqi;height:10cqi;background:#1c2228}.gw-adjust>span{display:flex;flex-direction:column;align-items:center;min-width:18cqi;gap:.6cqi}.gw-adjust b{font-weight:500}.gw-device-label{background:none!important;flex:1;min-width:0;justify-content:flex-start!important;text-align:left;padding:0!important}.gw-device-label>span{display:flex;flex-direction:column;gap:.8cqi;min-width:0}.gw-name{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.gw-power{width:9.2cqi;height:9.2cqi}.gw-mode{font-size:var(--wl)!important;height:9.2cqi}.gw-mode ha-icon{--mdc-icon-size:3cqi}.gw-text{white-space:pre-wrap;text-align:center}.gw-window .gw-content{gap:1cqi}.gw-window span{white-space:nowrap}.gw-shape{pointer-events:none}
    .free-grid{color:var(--text,#f1f3f5)}.grid-widget button{background:var(--bg,#101418)}.grid-widget .gw-fill,.grid-widget .gw-device-label{background:none}.grid-widget .gw-adjust button{background:var(--surface,#1c2228)}.grid-widget small,.grid-widget em{color:var(--muted,#a2adb6)}.grid-widget button[aria-pressed=true]{background:var(--active,#3d2b1d);color:var(--accent,#f4b679)}.grid-widget .gw-toggle{background:var(--muted)}.grid-widget .gw-toggle:after{background:var(--text)}.grid-widget .gw-lock[aria-checked=true] .gw-toggle{background:var(--accent)}.grid-widget .gw-lock[aria-checked=true] .gw-toggle:after{background:var(--bg)}
    .gw-adjust b[aria-busy=true]{color:var(--accent)}
    .gw-service_links .gw-content{padding:0}
    .gw-service_schedule:has(.gw-night){background:var(--surface)}
    .gw-service_schedule .gw-content:has(.gw-night){padding:.55cqi 1.7cqi}
    .grid-widget .gw-night{background:var(--surface);color:var(--text);padding:0;font-weight:500;line-height:1.14}
    .grid-widget .gw-night .gw-name{min-width:0}
    .grid-widget .gw-night small{display:block;font-weight:400;font-size:min(var(--wl),2.65cqi);text-align:var(--content-align);margin-top:.45cqi;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .grid-widget .gw-night:disabled{opacity:.78}
    .gw-service_links .gw-links button{min-height:min(100%,8.5cqi)!important;flex:1 0 auto;overflow:hidden;background:var(--wb);justify-content:var(--content-justify);padding:0 3cqi}
    .gw-service_links .gw-links button+button{border-top:1px solid var(--muted)}
    .gw-service_links .gw-links{gap:0;overscroll-behavior:contain}
    [data-design=contrast] .grid-widget{outline:1px solid var(--muted)}[data-design=minimal] .grid-widget{box-shadow:none}
    .grid-widget .gw-device-icon{flex-shrink:0;width:max(9.2cqi,var(--wi));height:100%;padding:0;background:none}.gw-device-label.gw-static{display:flex;align-items:center;height:100%;flex:1}.gw-device-icon.gw-static{display:flex;align-items:center;justify-content:center}.gw-static{cursor:default}
    .gw-header .gw-content{justify-content:flex-start}.gw-header .gw-title{flex:1}.gw-service_title .gw-text,.gw-service_status .gw-text,.gw-service_schedule .gw-text{min-width:0}
  `);

    const CONTENT_ALIGNMENTS={left:'По левому краю',center:'По центру',right:'По правому краю'};
  const ACTIVE_STYLES={soft:'Подсветка и рамка',icon:'Только значок',solid:'Заливка акцентом',none:'Без подсветки'};
  function mixHex(foreground,background,amount=.13){
    const rgb=value=>{let hex=value.slice(1);if(hex.length===3)hex=[...hex].map(c=>c+c).join('');return /^[0-9a-f]{6}$/i.test(hex)?hex.match(/../g).map(n=>parseInt(n,16)):null;};
    const a=rgb(foreground),b=rgb(background);return a&&b?'#'+a.map((n,i)=>Math.round(n*amount+b[i]*(1-amount)).toString(16).padStart(2,'0')).join(''):background;
  }
  function onAccent(value){
    let hex=value.slice(1);if(hex.length===3)hex=[...hex].map(c=>c+c).join('');
    if(!/^[0-9a-f]{6}$/i.test(hex))return '#101418';
    const a=hex.match(/../g).map(n=>parseInt(n,16)/255).map(n=>n<=.04045?n/12.92:((n+.055)/1.055)**2.4),l=a[0]*.2126+a[1]*.7152+a[2]*.0722;
    return (l+.05)/(.007+.05)>(1.05)/(l+.05)?'#101418':'#ffffff';
  }
  function readableAccent(accent,background,minimum=3){
    const luminance=value=>{let hex=value.slice(1);if(hex.length===3)hex=[...hex].map(c=>c+c).join('');if(!/^[0-9a-f]{6}$/i.test(hex))return null;const rgb=hex.match(/../g).map(n=>parseInt(n,16)/255).map(n=>n<=.04045?n/12.92:((n+.055)/1.055)**2.4);return rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722;};
    const base=luminance(background);if(base==null)return accent;
    const contrast=value=>{const l=luminance(value);return l==null?0:(Math.max(l,base)+.05)/(Math.min(l,base)+.05);};
    if(contrast(accent)>=minimum)return accent;const target=contrast('#000000')>contrast('#ffffff')?'#000000':'#ffffff';
    for(let step=1;step<=20;step++){const candidate=mixHex(target,accent,step/20);if(contrast(candidate)>=minimum)return candidate;}return target;
  }
  // An initial fill/text token lets icon-only styles keep each control's idle appearance.
  function visualState(c={},w={}){
    const p=palette(c),style=Object.hasOwn(ACTIVE_STYLES,w.active_style)?w.active_style:Object.hasOwn(ACTIVE_STYLES,c.active_style)?c.active_style:'soft';
    const accent=color(w.active_color,p.accent),soft=color(w.active_background,w.active_color?mixHex(accent,p.surface):p.active),solid=style==='solid',readable=readableAccent(accent,style==='soft'?soft:color(w.background,p.surface));
    return {'--state-accent':readable,'--on-state-accent':onAccent(accent),'--selected-bg':style==='soft'?soft:solid?accent:'initial','--selected-text':solid?onAccent(accent):style==='soft'?readableAccent(color(w.color,p.text),soft,4.5):'initial','--selected-icon':solid?onAccent(accent):style==='none'?color(w.icon_color,p.muted):readable,'--selected-shadow':['soft','solid'].includes(style)?'inset 0 0 0 1px '+(solid?accent:readable):'none','--switch-on':style==='none'?p.muted:accent};
  }
  function widgetVisualStyle(w,c){
    const alignment=Object.hasOwn(CONTENT_ALIGNMENTS,w.content_align)?w.content_align:Object.hasOwn(CONTENT_ALIGNMENTS,c.content_align)?c.content_align:'left';
    return Object.entries({...visualState(c,w),'--content-align':alignment,'--content-justify':{left:'flex-start',center:'center',right:'flex-end'}[alignment],'--content-items':{left:'flex-start',center:'center',right:'flex-end'}[alignment]}).map(([name,value])=>name+':'+value).join(';');
  }
  function applyVisualTheme(el,c,p){
    const radius=c.design==='contrast'?.8:c.design==='minimal'?1.7:2.5;
    for(const [name,value] of Object.entries({...visualState(c),'--on-accent':onAccent(p.accent),'--control-radius':`calc(${radius} * var(--u,1cqi))`,'--control-gap':'calc(1.7 * var(--u,1cqi))','--control-inset':'calc(2 * var(--u,1cqi))'}))el.style.setProperty(name,value);
    el.dataset.pressFeedback=c.press_feedback===false?'none':'soft';
  }
  function applyWidgetVisualTheme(el,w,c){
    const p=palette(c),accent=color(w.active_color,p.accent);
    for(const [name,value] of Object.entries({...visualState(c,{active_style:w.active_style,active_color:w.active_color,active_background:w.active_background}),'--accent':accent,'--on-accent':onAccent(accent)}))el.style.setProperty(name,value);
  }
  const VISUAL_UI_CSS=responsiveCss(`
    .screen button,.canvas .grid-widget button{transition:background-color .14s ease,color .14s ease,box-shadow .14s ease;-webkit-tap-highlight-color:transparent}
    .screen button:focus-visible,.screen input:focus-visible,.canvas .grid-widget button:focus-visible{outline-color:var(--state-accent,var(--accent))}
    .screen[data-press-feedback=soft] button:active:not(:disabled){filter:brightness(.93)}
    .screen[data-press-feedback=none] button:active{filter:none}
    .screen button:is([aria-pressed=true],[aria-selected=true],[aria-checked=true]):not([data-color-hue]),.canvas .grid-widget button:is([aria-pressed=true],[aria-selected=true],[aria-checked=true]){background:var(--selected-bg,var(--button-rest-bg,var(--surface)));color:var(--selected-text,var(--button-rest-color,inherit));box-shadow:var(--selected-shadow);border-color:transparent}
    .screen button:is([aria-pressed=true],[aria-selected=true],[aria-checked=true]):not([data-color-hue]) ha-icon,.canvas .grid-widget button:is([aria-pressed=true],[aria-selected=true],[aria-checked=true]) ha-icon{color:var(--selected-icon)}
    .screen .alarm-mode-list button,.screen .power,.screen .heat{--button-rest-color:var(--muted)}
    .screen .detail-toggle,.screen .detail-command,.grid-widget .gw-fill{--button-rest-bg:transparent}
    .screen .gw-power,.screen .gw-mode,.screen .power,.screen .mode{--button-rest-bg:var(--bg)}
    .screen .detail-toggle[aria-pressed=true] .detail-action-icon{background:var(--selected-bg,var(--bg));color:var(--selected-icon)}
    .screen .detail-toggle[aria-pressed=true] .detail-switch,.grid-widget .gw-lock[aria-checked=true] .gw-toggle{background:var(--switch-on)}
    .screen .detail-toggle[aria-pressed=true] .detail-switch:after,.grid-widget .gw-lock[aria-checked=true] .gw-toggle:after{background:var(--on-state-accent)}
    .screen .alarm-primary,.screen .pin-entry>[data-pin-submit]{background:var(--accent);color:var(--on-accent)}
    .screen .detail-option,.screen .detail-select-trigger,.screen .detail-picker-list button,.screen .alarm-mode-list button,.screen .alarm-primary,.screen .pin-pad button,.screen .pin-entry>[data-pin-submit],.grid-widget button{border-radius:var(--control-radius);gap:var(--control-gap)}
    .grid-widget .gw-content{justify-content:var(--content-justify);text-align:var(--content-align)}
    .grid-widget .gw-fill{justify-content:var(--content-justify);text-align:var(--content-align)}
    .grid-widget .gw-text{text-align:var(--content-align)}
    .grid-widget .gw-device-label{justify-content:var(--content-justify)!important;text-align:var(--content-align)}
    .grid-widget .gw-device-label>span,.grid-widget .gw-security>span,.grid-widget .gw-title{align-items:var(--content-items);text-align:var(--content-align);min-width:0}
    .grid-widget .gw-title>strong,.grid-widget .gw-device-label .gw-name{max-width:100%}
    .grid-widget .gw-leading-icon{display:flex;align-items:center!important;justify-content:center;flex-shrink:0;width:max(9.2cqi,var(--wi));height:100%}
    .grid-widget .gw-mode{min-width:0;max-width:38%;flex-shrink:1}.gw-mode-label{display:block;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .grid-widget .gw-security .gw-name{max-width:100%}.grid-widget .gw-security small{line-height:1.35;white-space:normal}
    .grid-widget .gw-lock{justify-content:var(--content-justify)!important}.grid-widget .gw-lock .gw-name{text-align:var(--content-align)}
    .grid-widget .gw-lock .gw-toggle{margin-inline-end:var(--control-inset)}
    .gw-thermostat .gw-content,.gw-sensor .gw-content,.gw-clock .gw-content{align-items:var(--content-items);justify-content:center}
    .gw-sensor .gw-state-value{white-space:normal;overflow-wrap:anywhere;line-height:1.15;max-width:100%}
    .gw-thermostat .gw-adjust{align-self:stretch}.gw-settings .gw-fill,.gw-service_back .gw-fill{justify-content:center}
    .screen .overlay header strong{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600}
    @media(prefers-reduced-motion:reduce){.screen button,.canvas .grid-widget button{transition:none}}
  `);

    // A range includes its lower bound. Only the first range extends to -infinity.
  const THRESHOLD_TARGETS={value:'Значение',icon:'Значок',background:'Фон',border:'Рамка'};
  const THRESHOLD_COLORS=['#61d6a1','#f5c659','#ff8078','#7fb9fa','#c7a2ff','#64d8de'];
  function thresholdNumber(value){
    if(typeof value==='number')return Number.isFinite(value)?value:null;
    if(typeof value!=='string')return null;
    const raw=value.trim().replace(',','.');
    if(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(raw))return null;
    const n=Number(raw);return Number.isFinite(n)?n:null;
  }
  function validThresholds(options){
    const ranges=options?.ranges,targets=options?.targets;
    return Array.isArray(targets)&&targets.some(k=>Object.hasOwn(THRESHOLD_TARGETS,k))&&
      Array.isArray(ranges)&&ranges.length>=2&&ranges.every((r,i)=>
        typeof r?.color==='string'&&/^#[a-f\d]{6}$/i.test(r.color)&&
        (i===0?r.from===null:Number.isFinite(r.from)&&(i===1||r.from>ranges[i-1].from))&&
        (r.label==null||typeof r.label==='string'));
  }
  function defaultThresholds(w,state,config){
    const a=state?.attributes||{},unit=w.unit||a.unit_of_measurement||'',n=thresholdNumber(state?.state);
    const co2=a.device_class==='carbon_dioxide'||/co[2₂]/i.test([w.label,w.entity,a.friendly_name].join(' '));
    let bounds=[50,80];
    if(co2&&/^ppm$/i.test(unit))bounds=[800,1200];
    else if(unit!=='%'&&n!=null&&n!==0){
      const size=10**Math.floor(Math.log10(Math.abs(n)));
      const start=Math.floor(n/size)*size;
      const pair=[start,start+size].map(v=>Number(v.toPrecision(10)));
      if(pair.every(Number.isFinite)&&pair[0]<pair[1])bounds=pair;
    }
    const colors=config.theme==='light'?['#14815a','#a46c00','#c5363a']:THRESHOLD_COLORS;
    return {enabled:true,targets:['value'],ranges:[null,...bounds].map((from,i)=>({from,color:colors[i],label:''}))};
  }
  function rangeIndex(ranges,n){
    let i=0;
    while(i+1<ranges.length&&n>=ranges[i+1].from)i++;
    return i;
  }
  function indicatorThreshold(w,n){
    const options=w.thresholds;
    if(options?.enabled!==true||!Number.isFinite(n)||!validThresholds(options))return null;
    const {ranges,targets}=options,index=rangeIndex(ranges,n),r=ranges[index];
    const background=targets.includes('background')?mixHex(r.color,w.background,.18):w.background;
    const ink=readableAccent(r.color,background,3);
    const styles=[
      '--range-color:'+ink,'--range-label:'+readableAccent(r.color,background,4.5),
      targets.includes('background')?'--wb:'+background:'',
      targets.includes('value')?'--range-value:'+ink:'',
      targets.includes('icon')?'--wic:'+ink:'',
      targets.includes('border')?'--range-border:'+r.color:''
    ].filter(Boolean);
    return {index,style:styles.join(';'),dot:targets.includes('icon')&&!w.icon,label:r.label?.trim()||''};
  }
  const THRESHOLD_CSS=responsiveCss(`
    .gw-sensor[data-range] .gw-content{border-radius:inherit;box-shadow:inset 0 0 0 max(1px,.35cqi) var(--range-border,transparent)}
    .gw-sensor[data-range] .gw-value{color:var(--range-value,var(--wc))}
    .gw-sensor[data-range] .gw-value em{color:var(--range-value,var(--muted))}
    .gw-sensor[data-range] small{min-width:0;max-width:100%}
    .gw-sensor .range-dot{width:1.75cqi;height:1.75cqi;border-radius:50%;background:var(--range-color);flex:none}
    .gw-sensor .range-heading{width:100%;line-height:1.18}
    .gw-sensor .range-heading ha-icon{--mdc-icon-size:min(var(--wi),var(--range-icon-limit))}
    .gw-sensor .range-name,.gw-sensor .range-caption{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .gw-sensor .range-caption{margin-inline-start:auto;flex:none;max-width:55%;font-size:min(var(--wl),2.45cqi);color:var(--range-label);font-weight:600}
  `);
  function rangeTitle(icon,label,band){
    const lead=band?.dot?'<span class="range-dot" aria-hidden="true"></span>':icon;
    if(!band?.label)return `<small>${lead}${esc(label)}</small>`;
    return `<small class="range-heading" title="${esc(label+' · '+band.label)}">${lead}<span class="range-name">${esc(label)}</span><span class="range-caption">${esc(band.label)}</span></small>`;
  }

  // A test value lives on the editor instance, outside the layout and its history.
  function thresholdInspector(editor,section,w){
    const t=(key,values)=>esc(editor.t(key,values));
    const q=s=>section.querySelector(s),all=s=>section.querySelectorAll(s);
    const state=()=>editor._hass?.states?.[w.entity];
    const sample=()=>editor.thresholdTest?.widget===w?editor.thresholdTest.value:null;
    const live=()=>thresholdNumber(state()?.state);
    const unit=()=>w.unit||state()?.attributes?.unit_of_measurement||'';
    const options=w.thresholds,enabled=options?.enabled===true,valid=validThresholds(options);
    const targetInput=(key,label)=>`<label class="range-target"><input type="checkbox" data-range-target="${key}" ${options.targets.includes(key)?'checked':''}>${t(label)}</label>`;
    const render=()=>thresholdInspector(editor,section,w);
    function change(next,rebuild=true){
      if(JSON.stringify(w.thresholds)===JSON.stringify(next))return;
      editor.remember(null,editor.t('Изменить цветовые пороги'));
      w.thresholds=next;
      if(rebuild)render();
      editor.renderCanvas();editor.renderHistory();
    }
    function edit(fn,rebuild=true){
      const next=clone(w.thresholds);fn(next);change(next,rebuild);
    }
    function resetTest(){editor.thresholdTest=null;editor.renderCanvas();}
    const showNumber=v=>String(v).replace('.',languageFor(editor.draft,editor._hass)==='ru'?',':'.');
    section.innerHTML=`<label class="range-enable"><input type="checkbox" data-range-enable ${enabled?'checked':''}>${t('Цветовые пороги')}<span data-range-unit>${esc(unit())}</span></label>`;
    q('[data-range-enable]').onchange=e=>{
      editor.thresholdTest=null;
      change({...valid?options:defaultThresholds(w,state(),editor.draft),enabled:e.target.checked});
    };
    editor.syncThresholds=null;
    if(!enabled)return;
    if(!valid){
      section.insertAdjacentHTML('beforeend',`<p class="hint">${t('Проверьте границы и цвета в макете.')}</p><button data-range-reset>${t('Задать заново')}</button>`);
      q('[data-range-reset]').onclick=()=>change(defaultThresholds(w,state(),editor.draft));
      return;
    }
    const row=(r,i)=>`<div class="range-row">
      <input type="color" data-range-color="${i}" value="${r.color}" aria-label="${t('Цвет диапазона {0}',{0:i+1})}">
      ${i===0?`<span class="range-first" data-range-first></span>`:
        `<label class="range-from">${t('От')}<input type="text" inputmode="decimal" data-range-from="${i}" aria-label="${t('Начало диапазона {0}',{0:i+1})}" value="${showNumber(r.from)}"></label>`}
      <input type="text" data-range-label="${i}" placeholder="${t('Подпись')}" aria-label="${t('Подпись диапазона {0}',{0:i+1})}" value="${esc(r.label||'')}">
      <button data-range-remove="${i}" aria-label="${t('Удалить диапазон {0}',{0:i+1})}" title="${t('Удалить диапазон {0}',{0:i+1})}" ${options.ranges.length<=2?'disabled':''}>×</button>
    </div>`;
    section.insertAdjacentHTML('beforeend',`
      <div class="range-targets">${Object.entries(THRESHOLD_TARGETS).map(([k,v])=>targetInput(k,v)).join('')}</div>
      <p class="range-note" data-range-note></p>
      <div class="range-rows">${options.ranges.map(row).join('')}</div>
      <div class="range-error" role="alert" hidden></div>
      <button data-range-add>${t('+ Диапазон')}</button>
      <p class="range-hint">${t('«От» включает границу. Сравнение идёт до округления. Подпись необязательна.')}</p>
      <div class="range-preview">
        <div><strong>${t('Предпросмотр')}</strong><button data-range-live>${t('К данным HA')}</button></div>
        <div class="range-slider"><input type="range" step="any" data-range-slider aria-label="${t('Пробное значение')}">
          <input type="text" inputmode="decimal" data-range-exact aria-label="${t('Точное пробное значение')}"></div>
        <output data-range-readout aria-live="polite"></output>
      </div>`);
    function validate(){
      const froms=[...all('[data-range-from]')],values=froms.map(f=>thresholdNumber(f.value));
      let bad=false;
      froms.forEach((f,i)=>{
        const error=values[i]==null||i>0&&values[i]<=values[i-1];
        f.setAttribute('aria-invalid',String(error));bad||=error;
      });
      const msg=q('.range-error');
      msg.hidden=!bad;msg.textContent=bad?editor.t('Введите числа по возрастанию без повторов.'):'';
      q('[data-range-add]').disabled=bad;
      return bad?null:values;
    }
    for(const input of all('[data-range-target]'))input.onchange=()=>{
      const targets=[...all('[data-range-target]:checked')].map(e=>e.dataset.rangeTarget);
      if(!targets.length){input.checked=true;return;}
      edit(v=>v.targets=targets,false);
    };
    for(const field of all('[data-range-from]')){
      field.oninput=validate;
      field.onchange=()=>{
        const values=validate();if(!values)return;
        edit(v=>values.forEach((n,i)=>v.ranges[i+1].from=n),false);
      };
    }
    for(const el of all('[data-range-color]'))el.onchange=()=>edit(v=>v.ranges[el.dataset.rangeColor].color=el.value,false);
    for(const el of all('[data-range-label]'))el.onchange=()=>edit(v=>v.ranges[el.dataset.rangeLabel].label=el.value,false);
    for(const button of all('[data-range-remove]'))button.onclick=()=>{
      if(w.thresholds.ranges.length>2)edit(v=>{v.ranges.splice(Number(button.dataset.rangeRemove),1);v.ranges[0].from=null;});
    };
    q('[data-range-add]').onclick=()=>{
      if(!validate())return;
      const ranges=w.thresholds.ranges,last=ranges.at(-1).from;
      const from=Number((last+(ranges.length>2?last-ranges.at(-2).from:Math.abs(last)*.5||1)).toPrecision(12));
      if(!Number.isFinite(from)||from<=last)return;
      edit(v=>v.ranges.push({from,color:THRESHOLD_COLORS[ranges.length%THRESHOLD_COLORS.length],label:''}));
      const input=q('[data-range-from="'+ranges.length+'"]');input.focus();input.select();
    };
    const slider=q('[data-range-slider]'),exact=q('[data-range-exact]');
    const test=n=>{editor.thresholdTest={widget:w,value:n};editor.renderCanvas();};
    slider.oninput=()=>test(Number(Number(slider.value).toPrecision(10)));
    exact.oninput=()=>{const n=thresholdNumber(exact.value);if(n!=null)test(n);};
    exact.onblur=()=>{editor.syncThresholds?.();};
    q('[data-range-live]').onclick=resetTest;
    editor.syncThresholds=()=>{
      if(!section.isConnected||editor.widget!==w)return;
      const {ranges,targets}=w.thresholds,lower=ranges[1].from,upper=ranges.at(-1).from;
      const span=(upper-lower)/(ranges.length-2)||Math.abs(lower)*.25||1;
      const current=sample()??live(),lo=Math.min(lower-span,current??lower),hi=Math.max(upper+span,current??upper);
      const chosen=current==null?-1:rangeIndex(ranges,current);
      const caption=chosen>=0?ranges[chosen].label:'';
      q('[data-range-unit]').textContent=unit();
      q('[data-range-first]').textContent=editor.t('До {0}',{0:showNumber(lower)});
      const note=q('[data-range-note]');
      note.textContent=live()==null?editor.t('Для окраски нужны числовые данные. Для проверки используйте ползунок.'):
        targets.includes('icon')&&!w.icon?editor.t('Если значок не задан, появится цветная точка.'):
        targets.includes('background')?editor.t('Цвет фона смешивается с основным фоном показателя.'):'';
      note.hidden=!note.textContent;
      for(const field of all('[data-range-target]'))field.disabled=field.checked&&targets.length===1;
      for(const [i,el] of [...all('.range-row')].entries())el.classList.toggle('is-current',i===chosen);
      if(!slider.matches(':active')){slider.min=lo;slider.max=hi;}
      slider.value=current??lower;
      const accent=chosen>=0?ranges[chosen].color:'#a2adb6';
      slider.style.accentColor=accent;
      if(editor.shadowRoot.activeElement!==exact)exact.value=current==null?'':showNumber(current);
      q('[data-range-live]').disabled=sample()==null;
      const readout=q('[data-range-readout]');
      readout.style.setProperty('--swatch',accent);
      readout.textContent=[sample()!=null?editor.t('Тест'):editor.t('Данные HA'),current==null?'—':(showNumber(current)+' '+unit()).trim(),caption].filter(Boolean).join(' · ');
    };
    editor.syncThresholds();
  }

  const THRESHOLD_EDITOR_CSS=`
    .thresholds{border:1px solid #425366;border-radius:12px;padding:12px;margin:12px 0;background:#151e29;color:#e5edf5}
    .thresholds [hidden]{display:none!important}
    .thresholds .range-enable,.thresholds .range-target{display:flex;gap:8px;align-items:center;cursor:pointer}
    .range-enable{font-size:15px;font-weight:600;min-height:22px}
    .range-enable span{margin-left:auto;font-size:12px;color:#c0cfdd;font-weight:400;max-width:38%;overflow-wrap:anywhere}
    .thresholds input[type=checkbox]{width:16px;height:16px;margin:0;accent-color:#f4b679}
    .thresholds input:focus-visible,.thresholds button:focus-visible{outline:2px solid #efb26d;outline-offset:1px}
    .range-targets{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:12px 0}
    .range-target{background:#202c39;border-radius:7px;min-height:33px;padding:5px 8px;font-size:13px}
    .range-target:has(:checked){background:#354151;color:white}
    .range-target input:disabled{opacity:1}
    .range-row{display:grid;grid-template-columns:33px minmax(78px,1fr) minmax(52px,1.1fr) 26px;gap:5px;align-items:center;margin:3px -4px;padding:4px;border-radius:8px}
    .range-row.is-current{background:#304155;box-shadow:inset 0 0 0 1px #526579}
    .thresholds input[type=text],.thresholds input[type=color]{width:100%;height:34px;background:#0e161f;border:1px solid #46596f;color:#f8fbff;font-size:13px;padding:5px 6px;min-width:0;border-radius:6px}
    .thresholds input[type=color]{padding:2px;cursor:pointer}
    .thresholds input[type=color]::-webkit-color-swatch-wrapper{padding:1px}
    .thresholds input[type=color]::-webkit-color-swatch{border:0;border-radius:4px}
    .range-first,.range-from{display:flex;align-items:center;gap:5px;font-size:13px;color:#cedbe7;white-space:nowrap;overflow:hidden}
    .thresholds [aria-invalid=true]{border-color:#ff9187!important}
    .range-error{color:#ffaaa2;font-size:13px;margin:7px 0}
    .thresholds button{font-size:13px;min-height:30px}
    .thresholds [data-range-remove]{background:none;border:none;padding:0;color:#cbdaeb;font-size:20px}
    .thresholds [data-range-remove]:hover:not(:disabled){background:#5e2c32;color:#ffe4e4}
    .thresholds [data-range-add]{width:100%;padding:6px;margin-top:3px}
    .range-hint,.range-note{font-size:12px;color:#bdcddd;line-height:1.45;margin:8px 0}
    .range-preview{padding-top:8px;border-top:1px solid #39495b;font-size:13px}
    .range-preview>div{display:flex;align-items:center;justify-content:space-between;gap:10px}
    .thresholds [data-range-live]{padding:3px 8px;font-size:12px}
    .range-slider{margin:8px 0}
    .range-slider input[type=range]{width:100%;min-width:0;height:26px;margin:0;cursor:pointer}
    .range-slider input[type=text]{flex:0 0 82px;text-align:center}
    .range-preview output{display:flex;gap:7px;align-items:center;min-height:16px;color:#d4dfeb;overflow-wrap:anywhere;font-size:13px}
    .range-preview output:before{content:'';flex:none;width:9px;height:9px;border-radius:50%;background:var(--swatch)}
  `;

    // Geometry uses logical canvas pixels; the editor converts a screen-pixel tolerance.
  function alignmentTargets(axis,size,widgets,selected){
    const position=axis==='x'?'x':'y',length=axis==='x'?'w':'h',limit=axis==='x'?size.width:size.height;
    const targets=[{value:0,anchor:0,panel:true},{value:limit/2,anchor:.5,panel:true},{value:limit,anchor:1,panel:true}];
    for(const w of widgets){
      if(w.id===selected||w.visible===false)continue;
      for(const anchor of [0,.5,1])targets.push({value:w[position]+w[length]*anchor,anchor,widget:w});
    }
    return targets;
  }
  function snapAxis(value,anchors,targets,min,max,options){
    const raw=clamp(value,min,max),grid=options.grid?clamp(Math.round(raw/options.step)*options.step,min,max):raw;
    let best=null;
    if(options.objects){
      for(const source of anchors)for(const target of targets){
        const next=target.value-source.offset,distance=Math.abs(next-raw);
        if(next<min-1e-7||next>max+1e-7||distance>options.tolerance)continue;
        const rank=source.anchor===target.anchor?(source.anchor===.5?(target.panel?0:1):2):3;
        if(!best||distance<best.distance-1e-7||Math.abs(distance-best.distance)<1e-7&&rank<best.rank)best={value:next,distance,rank,target,source};
      }
    }
    return {value:best?clamp(best.value,min,max):grid,match:best};
  }
  function snapGeometry(start,handle,dx,dy,widgets,size,options){
    const xTargets=alignmentTargets('x',size,widgets,start.id),yTargets=alignmentTargets('y',size,widgets,start.id);
    let rect={x:start.x,y:start.y,w:start.w,h:start.h},x,y;
    if(!handle){
      x=snapAxis(start.x+dx,[{offset:0,anchor:0},{offset:start.w/2,anchor:.5},{offset:start.w,anchor:1}],xTargets,0,size.width-start.w,options);
      y=snapAxis(start.y+dy,[{offset:0,anchor:0},{offset:start.h/2,anchor:.5},{offset:start.h,anchor:1}],yTargets,0,size.height-start.h,options);
      rect.x=x.value;rect.y=y.value;
    }else{
      if(handle.includes('e')){x=snapAxis(start.x+start.w+dx,[{offset:0,anchor:1}],xTargets,start.x+32,size.width,options);rect.w=x.value-start.x;}
      if(handle.includes('w')){x=snapAxis(start.x+dx,[{offset:0,anchor:0}],xTargets,0,start.x+start.w-32,options);rect.x=x.value;rect.w=start.x+start.w-x.value;}
      if(handle.includes('s')){y=snapAxis(start.y+start.h+dy,[{offset:0,anchor:1}],yTargets,start.y+32,size.height,options);rect.h=y.value-start.y;}
      if(handle.includes('n')){y=snapAxis(start.y+dy,[{offset:0,anchor:0}],yTargets,0,start.y+start.h-32,options);rect.y=y.value;rect.h=start.y+start.h-y.value;}
    }
    const guides=[];
    if(options.guides){
      for(const [axis,result,targets] of [['x',x,xTargets],['y',y,yTargets]]){
        if(!result)continue;
        if(result.match){guides.push({axis,...result.match.target});continue;}
        const position=axis==='x'?rect.x:rect.y,length=axis==='x'?rect.w:rect.h;
        const anchors=handle?[handle.includes(axis==='x'?'e':'s')?1:0]:[.5,0,1];
        // Exact coincidences can still be shown when magnetic snapping is disabled.
        const target=targets.find(t=>anchors.some(a=>Math.abs(position+length*a-t.value)<1e-6));
        if(target)guides.push({axis,...target});
      }
    }
    return {rect,guides};
  }

    // Built-in layouts contain no entity, device, account or server bindings.
  const PANEL_TEMPLATES = {"climate-comfort":{"room":"Комната","night_start":"00:00","night_end":"08:00","idle_seconds":60,"type":"custom:hmi-room-panel","pages":[],"widgets":[{"id":"header","type":"header","x":16,"y":16,"w":396,"h":40,"label":"Комната","font_size":22,"show_settings":false,"label_size":13,"icon_size":24,"radius":16,"background":"#101418","color":"#f1f3f5","icon_color":"#a2adb6","icon":"","visible":true},{"id":"settings","type":"settings","x":420,"y":16,"w":44,"h":40,"label":"","icon_size":24,"radius":12,"font_size":22,"label_size":13,"background":"#1c2228","color":"#f1f3f5","icon_color":"#a2adb6","icon":"mdi:cog-outline","visible":true},{"id":"climate","type":"thermostat","x":16,"y":64,"w":448,"h":176,"label":"","font_size":64,"label_size":13,"icon_size":24,"radius":16,"background":"#101418","color":"#f1f3f5","icon_color":"#a2adb6","icon":"","visible":true},{"id":"humidity","type":"sensor","x":16,"y":248,"w":144,"h":64,"label":"","font_size":24,"label_size":13,"icon_size":24,"radius":16,"background":"#1c2228","color":"#f1f3f5","icon_color":"#a2adb6","icon":"","visible":true},{"id":"co2","type":"sensor","x":168,"y":248,"w":144,"h":64,"label":"","font_size":24,"label_size":13,"icon_size":24,"radius":16,"background":"#1c2228","color":"#f1f3f5","icon_color":"#a2adb6","icon":"","visible":true},{"id":"voc","type":"sensor","x":320,"y":248,"w":144,"h":64,"label":"","font_size":24,"label_size":13,"icon_size":24,"radius":16,"background":"#1c2228","color":"#f1f3f5","icon_color":"#a2adb6","icon":"","visible":true},{"id":"nightlight","type":"light","x":16,"y":320,"w":448,"h":56,"label":"","font_size":16,"label_size":13,"icon_size":24,"radius":16,"background":"#1c2228","color":"#f1f3f5","icon_color":"#a2adb6","icon":"mdi:lamp-outline","visible":true},{"id":"humidifier","type":"humidifier","x":16,"y":384,"w":448,"h":56,"label":"","font_size":16,"label_size":13,"icon_size":24,"radius":16,"background":"#1c2228","color":"#f1f3f5","icon_color":"#a2adb6","icon":"mdi:air-humidifier","visible":true},{"id":"window","type":"window","x":264,"y":448,"w":200,"h":32,"label":"","font_size":12,"icon_size":16,"label_size":13,"radius":16,"background":"#101418","color":"#f1f3f5","icon_color":"#a2adb6","icon":"mdi:window-closed-variant","visible":true},{"id":"heat","type":"button","x":16,"y":444,"w":128,"h":32,"label":"","font_size":12,"icon_size":18,"icon":"mdi:fire","label_size":13,"radius":16,"background":"#1c2228","color":"#f1f3f5","icon_color":"#a2adb6","visible":true}],"service_menu":{"widgets":[{"id":"service_back","type":"service_back","x":16,"y":16,"w":44,"h":44,"label":"","radius":12,"font_size":22,"label_size":13,"icon_size":24,"background":"#1c2228","color":"#f1f3f5","icon_color":"#a2adb6","icon":"mdi:arrow-left","visible":true},{"id":"service_title","type":"service_title","x":72,"y":16,"w":392,"h":44,"label":"","font_size":18,"background":"#101418","label_size":13,"icon_size":24,"radius":16,"color":"#f1f3f5","icon_color":"#a2adb6","icon":"","visible":true},{"id":"service_lock","type":"service_lock","x":16,"y":96,"w":448,"h":56,"label":"","font_size":16,"label_size":13,"icon_size":24,"radius":16,"background":"#1c2228","color":"#f1f3f5","icon_color":"#a2adb6","icon":"mdi:shield-lock-outline","visible":true},{"id":"service_status","type":"service_status","x":16,"y":160,"w":448,"h":32,"font_size":13,"background":"#101418","color":"#a2adb6","label_size":13,"icon_size":24,"radius":16,"icon_color":"#a2adb6","icon":"","visible":true},{"id":"service_schedule","type":"service_schedule","x":16,"y":208,"w":448,"h":48,"font_size":14,"background":"#101418","color":"#a2adb6","label_size":13,"icon_size":24,"radius":16,"icon_color":"#a2adb6","icon":"","visible":true},{"id":"service_pin","type":"service_pin","x":96,"y":272,"w":288,"h":48,"label":"","font_size":16,"label_size":13,"icon_size":24,"radius":16,"background":"#1c2228","color":"#f1f3f5","icon_color":"#a2adb6","icon":"mdi:shield-key-outline","visible":true},{"id":"service_clock","type":"service_clock","x":96,"y":328,"w":288,"h":48,"label":"","font_size":16,"visible":true,"label_size":13,"icon_size":24,"radius":16,"background":"#1c2228","color":"#f1f3f5","icon_color":"#a2adb6","icon":"mdi:clock-outline"},{"id":"service_exit","type":"service_exit","x":96,"y":392,"w":288,"h":48,"label":"","font_size":16,"label_size":13,"icon_size":24,"radius":16,"background":"#1c2228","color":"#f1f3f5","icon_color":"#a2adb6","icon":"mdi:exit-to-app","visible":true}]},"layout_version":3},"blank":{"type":"custom:hmi-room-panel","room":"Комната","pages":[],"widgets":[{"id":"header","type":"header","x":16,"y":16,"w":396,"h":40,"label":"Комната","font_size":22,"show_settings":false,"label_size":13,"icon_size":24,"radius":16,"background":"#101418","color":"#f1f3f5","icon_color":"#a2adb6","icon":"","visible":true},{"id":"settings","type":"settings","x":420,"y":16,"w":44,"h":40,"label":"","icon_size":24,"radius":12,"font_size":22,"label_size":13,"background":"#1c2228","color":"#f1f3f5","icon_color":"#a2adb6","icon":"mdi:cog-outline","visible":true}],"service_menu":{"widgets":[{"id":"service_back","type":"service_back","x":16,"y":16,"w":44,"h":44,"label":"","radius":12,"font_size":22,"label_size":13,"icon_size":24,"background":"#1c2228","color":"#f1f3f5","icon_color":"#a2adb6","icon":"mdi:arrow-left","visible":true},{"id":"service_title","type":"service_title","x":72,"y":16,"w":392,"h":44,"label":"","font_size":18,"background":"#101418","label_size":13,"icon_size":24,"radius":16,"color":"#f1f3f5","icon_color":"#a2adb6","icon":"","visible":true},{"id":"service_lock","type":"service_lock","x":16,"y":96,"w":448,"h":56,"label":"","font_size":16,"label_size":13,"icon_size":24,"radius":16,"background":"#1c2228","color":"#f1f3f5","icon_color":"#a2adb6","icon":"mdi:shield-lock-outline","visible":true},{"id":"service_status","type":"service_status","x":16,"y":160,"w":448,"h":32,"font_size":13,"background":"#101418","color":"#a2adb6","label_size":13,"icon_size":24,"radius":16,"icon_color":"#a2adb6","icon":"","visible":true},{"id":"service_schedule","type":"service_schedule","x":16,"y":208,"w":448,"h":48,"font_size":14,"background":"#101418","color":"#a2adb6","label_size":13,"icon_size":24,"radius":16,"icon_color":"#a2adb6","icon":"","visible":true},{"id":"service_pin","type":"service_pin","x":96,"y":272,"w":288,"h":48,"label":"","font_size":16,"label_size":13,"icon_size":24,"radius":16,"background":"#1c2228","color":"#f1f3f5","icon_color":"#a2adb6","icon":"mdi:shield-key-outline","visible":true},{"id":"service_clock","type":"service_clock","x":96,"y":328,"w":288,"h":48,"label":"","font_size":16,"visible":true,"label_size":13,"icon_size":24,"radius":16,"background":"#1c2228","color":"#f1f3f5","icon_color":"#a2adb6","icon":"mdi:clock-outline"},{"id":"service_exit","type":"service_exit","x":96,"y":392,"w":288,"h":48,"label":"","font_size":16,"label_size":13,"icon_size":24,"radius":16,"background":"#1c2228","color":"#f1f3f5","icon_color":"#a2adb6","icon":"mdi:exit-to-app","visible":true}]},"layout_version":3}};
  const TEMPLATE_BINDINGS=new Set(['entity','entity_id','entities','temperature_entity','heating','temperature','humidity','co2','voc','nightlight','humidifier','window','device_id','area_id','floor_id','label_id']);
  function withoutBindings(value){if(Array.isArray(value))return value.map(withoutBindings);if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).filter(([key])=>!TEMPLATE_BINDINGS.has(key)).map(([key,item])=>[key,withoutBindings(item)]));return value;}
  function panelTemplate(id,room='Комната',c={}){
    if(!Object.hasOwn(PANEL_TEMPLATES,id))throw new Error('Неизвестный шаблон');
    const result=clone(PANEL_TEMPLATES[id]);result.room=room;
    result.widgets.filter(w=>w.type==='header'&&w.label==='Комната').forEach(w=>w.label=room);
    const size=panelSize(c);if(size.width!==480||size.height!==480)resizePanel(result,size.width,size.height);
    if(c.design||c.theme)applyDesign(result,c.design||'calm',c.theme||'dark');
    return result;
  }

    const DEVICE_ACTIONS={details:'Открыть параметры',toggle:'Включить / выключить',none:'Ничего не делать'};
  const DETAIL_LABELS={power:'Включение / выключение',brightness:'Яркость',color_temp:'Температура света',color:'Цвет RGB',white:'Белый свет',effect:'Световые эффекты',humidity:'Целевая влажность',mode:'Режим',percentage:'Скорость / мощность',oscillating:'Поворот',direction:'Направление'};
  const EXTRA_DOMAINS=['number','input_number','select','input_select','switch','input_boolean','button','input_button','sensor','binary_sensor'];
  const deviceAction = (w,part) => Object.hasOwn(DEVICE_ACTIONS,w[part+'_action'])?w[part+'_action']:'details';
  const stringList = value => Array.isArray(value)?value.filter(v=>typeof v==='string').slice(0,100):[];
  // An unrelated numeric mode is not necessarily a preset index.
  function reportedMode(list,primary,fallback){
    for(const value of [primary,fallback])if(value!=null&&list.includes(String(value)))return String(value);
    return '';
  }
  function deviceCapabilities(w,hass,config={}){
    const t=(key,values)=>tr(config,hass,key,values);
    const s=hass?.states?.[w.entity],a=s?.attributes||{},domain=w.entity?.split('.')[0],out=[];
    const add=(key,kind,properties={})=>out.push({key,label:t(DETAIL_LABELS[key]),kind,...properties});
    if(['light','switch','fan','humidifier'].includes(domain))add('power','toggle',{value:s?.state==='on'});
    if(domain==='light'){
      const modes=stringList(a.supported_color_modes),known=modes.length>0;
      const rgb=modes.some(m=>['hs','xy','rgb','rgbw','rgbww'].includes(m));
      if(known?modes.some(m=>['brightness','color_temp','hs','xy','rgb','rgbw','rgbww','white'].includes(m)):a.brightness!=null)add('brightness','range',{min:1,max:100,step:1,value:Math.round(finite(a.brightness,255)*100/255),unit:'%'});
      if(known?modes.includes('color_temp'):a.color_temp_kelvin!=null||a.color_temp!=null){const min=finite(a.min_color_temp_kelvin,a.max_mireds?Math.round(1000000/a.max_mireds):2000),max=finite(a.max_color_temp_kelvin,a.min_mireds?Math.round(1000000/a.min_mireds):6535);if(min>0&&max>=min)add('color_temp','range',{min,max,step:1,value:finite(a.color_temp_kelvin,a.color_temp?Math.round(1000000/a.color_temp):min),unit:'K'});}
      if(rgb||!known&&Array.isArray(a.hs_color))add('color','color',{value:Array.isArray(a.hs_color)?a.hs_color:[0,100]});
      if(modes.includes('white'))add('white','button');
      const effects=stringList(a.effect_list);if(effects.length)add('effect','select',{options:effects,value:a.effect||''});
    }
    if(domain==='humidifier'){
      const min=finite(a.min_humidity,0),max=finite(a.max_humidity,100);if(min>=0&&max<=100&&max>=min)add('humidity','range',{min,max,step:Math.max(.1,finite(a.target_humidity_step,1)),value:finite(a.humidity??a.target_humidity,min),unit:'%'});
      const modes=stringList(a.available_modes);if(modes.length)add('mode','select',{options:modes,value:reportedMode(modes,a.mode)});
    }
    if(domain==='fan'){
      const features=Number(a.supported_features)||0,has=(flag,attribute)=>(features&flag)!==0||!Object.hasOwn(a,'supported_features')&&Object.hasOwn(a,attribute);
      const modes=stringList(a.preset_modes);if(modes.length)add('mode','select',{options:modes,value:reportedMode(modes,a.preset_mode,a.mode)});
      if(has(1,'percentage'))add('percentage','range',{min:0,max:100,step:Math.max(.1,finite(a.percentage_step,1)),value:finite(a.percentage,0),unit:'%'});
      if(has(2,'oscillating'))add('oscillating','toggle',{value:!!a.oscillating});
      if(has(4,'direction'))add('direction','select',{options:['forward','reverse'],value:a.direction||'forward'});
    }
    return out;
  }
  function selectedDeviceControls(w,hass,onlyModes=false,config={}){
    const t=(key,values)=>tr(config,hass,key,values);return deviceCapabilities(w,hass,config).filter(c=>(!onlyModes||c.key==='mode')&&(!Array.isArray(w.details_controls)||w.details_controls.includes(c.key)));}
  const detailExtras = w => Array.isArray(w.details_entities)?w.details_entities.filter(e=>e&&typeof e.entity==='string'&&/^[a-z_]+\.[a-z0-9_]+$/.test(e.entity)&&EXTRA_DOMAINS.includes(e.entity.split('.')[0])).slice(0,8):[];
  const extraAvailable = (id,hass) => actionable(id,hass?.states?.[id]);
  const modeLabel = (value,c={},hass) => {const key=MODE_NAMES[value]||({forward:'Прямое',reverse:'Обратное'})[value];return key?tr(c,hass,key):value;};
  function detailControlMarkup(c,disabled,drafts={},config={},hass){
    const t=(key,values)=>tr(config,hass,key,values);
    const disabledAttr=disabled?'disabled':'',draft=drafts[c.key]?.value,value=draft??c.value;
    const input=(key,val,min,max,step,unit='',css='',track='')=>{
      const progress=max>min?clamp((Number(val)-min)/(max-min)*100,0,100):0;
      return `<label class="detail-range"><span>${key==='color_hue'?t("Оттенок"):key==='color_sat'?t("Насыщенность"):esc(c.label)}</span><output data-detail-output="${esc(key)}" data-detail-unit="${esc(unit)}">${esc(formatNumber(val,Math.min(3,(String(step).split('.')[1]||'').length),config,hass))}<small>${esc(unit)}</small></output><input type="range" class="${css}" style="--range-progress:${progress}%;${track?'--range-track:'+track+';':''}" data-device-control="${esc(key)}" data-value="${esc(val)}" min="${min}" max="${max}" step="${step}" value="${esc(val)}" aria-label="${key==='color_hue'?t("Оттенок"):key==='color_sat'?t("Насыщенность"):esc(c.label)}" ${disabledAttr}>${key==='color_temp'?ownedHtml("<span class=\"range-ends\"><span>Тёплый</span><span>Холодный</span></span>",key=>t(key)):''}</label>`;
    };
    let body='';
    if(c.kind==='range')body=input(c.key,clamp(finite(value,c.min),c.min,c.max),c.min,c.max,c.step,c.unit,c.key==='color_temp'?'temperature-range':'',c.key==='color_temp'?'linear-gradient(90deg,#eea568,#f6e5c8 50%,#b5d9ff)':'');
    else if(c.kind==='select'){
      const title=o=>['mode','direction'].includes(c.key)?modeLabel(o,config,hass):o;
      body=`<div class="detail-select"><span>${esc(c.label)}</span>${c.options.length<=4?`<div class="detail-options" data-choice-count="${c.options.length}" role="group" aria-label="${esc(c.label)}">${c.options.map(o=>`<button class="detail-option" data-choice-key="${esc(c.key)}" data-choice-value="${esc(o)}" aria-pressed="${o===value}" ${disabledAttr}><span>${esc(title(o))}</span><span class="choice-check" aria-hidden="true"></span></button>`).join('')}</div>`:`<button class="detail-select-trigger" data-choice-open="${esc(c.key)}" aria-haspopup="dialog" aria-label="${esc(c.label)}" ${disabledAttr}><span>${esc(value?title(value):t('Выберите'))}</span>${widgetIcon('mdi:chevron-down')}</button>`}</div>`;
    }
    else if(c.kind==='color'){
      const hue=drafts.color_hue?.value??value?.[0]??0,sat=drafts.color_sat?.value??value?.[1]??100;
      const safeHue=clamp(finite(hue,0),0,360),safeSat=clamp(finite(sat,100),0,100);
      body=`<div class="detail-color-title"><span>${esc(t("Цвет света"))}</span><span class="detail-color-sample" style="background:hsl(${safeHue} ${safeSat}% 50%)" data-color-sample></span></div><div class="color-swatches">${[0,30,60,120,180,210,270,300].map(h=>`<button data-color-hue="${h}" aria-label="${esc(t("Цвет"))} ${h}°" aria-pressed="${safeHue===h&&safeSat===100}" style="--swatch:hsl(${h} 100% 50%)" ${disabledAttr}></button>`).join('')}</div>${input('color_hue',hue,0,360,1,'°','hue-range','linear-gradient(90deg,#ff5c5c,#f8d860,#83d978,#6bd5da,#6b9eed,#bd84e8,#ff5c5c)')}${input('color_sat',sat,0,100,1,'%','','linear-gradient(90deg,#92979e,hsl('+safeHue+' 100% 50%))')}`;
    }else if(c.kind==='toggle')body=`<button class="wide detail-toggle" data-device-control="${esc(c.key)}" aria-pressed="${!!value}" aria-label="${esc(c.key==='power'?(value?t("Выключить"):t("Включить")):c.label)}" ${disabledAttr}><span class="detail-action-icon">${widgetIcon(c.key==='power'?'mdi:power':'mdi:toggle-switch-outline')}</span><span class="detail-action-text"><span>${esc(c.key==='power'?t("Питание"):c.label)}</span><small>${value?t("Включено"):t("Выключено")}</small></span><span class="detail-switch" aria-hidden="true"></span></button>`;
    else body=`<button class="wide detail-command" data-device-control="${esc(c.key)}" ${disabledAttr}><span class="detail-action-icon">${widgetIcon(c.key==='white'?'mdi:white-balance-sunny':'mdi:gesture-tap-button')}</span><span class="detail-action-text">${esc(c.key==='white'?t("Включить белый свет"):c.label)}</span>${widgetIcon('mdi:chevron-right')}</button>`;
    return `<section class="detail-control" data-control-id="${esc(c.key)}">${body}</section>`;
  }
  function extraControl(w,item,hass,config={}){
    const t=(key,values)=>tr(config,hass,key,values);
    const state=hass?.states?.[item.entity],a=state?.attributes||{},domain=item.entity.split('.')[0],label=widgetLabel({entity:item.entity,label:item.label},hass,config),key='extra:'+item.entity;
    if(['number','input_number'].includes(domain)&&a.min!=null&&a.max!=null&&Number.isFinite(Number(a.min))&&Number.isFinite(Number(a.max))&&Number(a.max)>=Number(a.min))return {key,label,kind:'range',min:Number(a.min),max:Number(a.max),step:Math.max(.001,finite(a.step,1)),unit:a.unit_of_measurement||'',value:finite(state?.state,Number(a.min))};
    if(['select','input_select'].includes(domain))return {key,label,kind:'select',options:stringList(a.options),value:state?.state};
    if(['switch','input_boolean'].includes(domain))return {key,label,kind:'toggle',value:state?.state==='on'};
    if(['button','input_button'].includes(domain))return {key,label,kind:'button'};
    return {key,label,kind:'read',value:isValid(state)?state.state+(a.unit_of_measurement?' '+a.unit_of_measurement:''):t("Недоступно")};
  }
  const DEVICE_CHOICE_UI={
    deviceChoiceControl(key){
      const info=this.deviceDetails;if(!info)return null;const w=info.widget;
      const item=detailExtras(w).find(e=>'extra:'+e.entity===key);
      const control=item?extraControl(w,item,this._hass,this.config):selectedDeviceControls(w,this._hass,info.onlyModes,this.config).find(c=>c.key===key);
      return control?.kind==='select'?{control,disabled:item?!extraAvailable(item.entity,this._hass):!isValid(this._hass?.states[w.entity])}:null;
    },
    chooseDeviceOption(key,value){
      const found=this.deviceChoiceControl(key);if(!found||found.disabled||!found.control.options.includes(value))return;
      const quick=this.deviceDetails.onlyModes;this.lastTouch=Date.now();this.applyDeviceControl(key,value);
      if(quick)this.close();else this.dismissDeviceChoice();
    },
    openDeviceChoice(key){
      const found=this.deviceChoiceControl(key);if(!found||found.disabled)return;
      this.deviceChoice={key,returnFocus:[...this.all('[data-choice-open]')].find(b=>b.dataset.choiceOpen===key)};this.lastTouch=Date.now();this.refreshDeviceChoice();
      requestAnimationFrame(()=>{if(this.deviceChoice?.key===key)this.q('[data-choice-picker] [tabindex="0"]')?.focus({preventScroll:true});});
    },
    dismissDeviceChoice(restoreFocus=true){
      const trigger=this.deviceChoice?.returnFocus;this.deviceChoice=null;const picker=this.q('[data-choice-picker]');if(picker)picker.hidden=true;
      const body=this.q('[data-grid-details]'),header=this.q('[data-overlay="grid-details"]>header');if(body)body.inert=false;if(header)header.inert=false;
      if(restoreFocus&&trigger?.isConnected&&!trigger.disabled)trigger.focus({preventScroll:true});
    },
    refreshDeviceChoice(){
      if(!this.deviceChoice)return;const found=this.deviceChoiceControl(this.deviceChoice.key);if(!found){this.dismissDeviceChoice();return;}
      const {control:c,disabled}=found,key=c.key,value=this.deviceDrafts[key]?.value??c.value;
      let picker=this.q('[data-choice-picker]');
      if(!picker){picker=document.createElement('section');picker.className='detail-picker';picker.dataset.choicePicker='';picker.setAttribute('role','dialog');picker.setAttribute('aria-modal','true');picker.setAttribute('aria-labelledby','device-choice-title');this.q('[data-overlay="grid-details"]').append(picker);
        picker.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;if(b.hasAttribute('data-choice-cancel')){if(this.deviceDetails?.onlyModes)this.close();else this.dismissDeviceChoice();}else if(b.dataset.choiceKey)this.chooseDeviceOption(b.dataset.choiceKey,b.dataset.choiceValue);});
        picker.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();if(this.deviceDetails?.onlyModes)this.close();else this.dismissDeviceChoice();return;}const list=[...picker.querySelectorAll('[role=option]:not(:disabled)')],index=list.indexOf(e.target);if(index<0||!['ArrowDown','ArrowUp','Home','End'].includes(e.key))return;e.preventDefault();const next=e.key==='Home'?0:e.key==='End'?list.length-1:(index+(e.key==='ArrowDown'?1:-1)+list.length)%list.length;list.forEach((b,i)=>b.tabIndex=i===next?0:-1);list[next]?.focus();});
      }
      const selected=c.options.includes(value)?value:c.options[0];
      patchMarkup(picker,`<header><button class="icon" data-choice-cancel aria-label="${esc(this.t('Назад'))}">${widgetIcon('mdi:arrow-left')}</button><strong id="device-choice-title">${esc(c.label)}</strong></header><p class="device-summary">${esc(widgetLabel(this.deviceDetails.widget,this._hass,this.config))}</p><div class="detail-picker-list" role="listbox" aria-label="${esc(c.label)}">${c.options.map(o=>`<button role="option" aria-selected="${o===value}" tabindex="${o===selected?0:-1}" data-choice-key="${esc(key)}" data-choice-value="${esc(o)}" ${disabled?'disabled':''}><span>${esc(['mode','direction'].includes(key)?modeLabel(o,this.config,this._hass):o)}</span><span class="choice-check" aria-hidden="true"></span></button>`).join('')}</div>`);
      picker.hidden=false;this.q('[data-grid-details]').inert=true;this.q('[data-overlay="grid-details"]>header').inert=true;
    }
  };
  const DEVICE_DETAILS_CSS=`
    .screen{--detail-radius:3.3cqi;--detail-line:#78859338}
    .screen[data-design=minimal]{--detail-radius:1.7cqi}
    .screen[data-design=contrast]{--detail-radius:.8cqi;--detail-line:var(--muted)}
    [data-grid-details]{display:block;overflow:auto;overscroll-behavior:contain;touch-action:pan-y;padding:2.5cqi 0 3cqi;width:100%;scrollbar-width:thin;scrollbar-color:var(--muted) transparent}
    .device-summary{font-size:3cqi;color:var(--muted);margin:0 0 2.5cqi;line-height:1.5}
    .detail-control{padding:2.5cqi;background:var(--surface);border:1px solid var(--detail-line);border-radius:var(--detail-radius);margin-bottom:2cqi;font-size:3.3cqi}
    .detail-control:last-child{margin-bottom:0}
    .detail-range{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;column-gap:2cqi;row-gap:.8cqi;min-width:0}
    .detail-range>span:first-child{font-weight:500;line-height:1.3}
    .detail-range output{display:flex;align-items:baseline;gap:.8cqi;color:var(--text);font-size:4.2cqi;font-weight:600;line-height:1.3;font-variant-numeric:tabular-nums;white-space:nowrap}
    .detail-range output small{font-size:2.7cqi;color:var(--muted);font-weight:400}
    .detail-range input{appearance:none;-webkit-appearance:none;grid-column:1/-1;width:100%;height:11.7cqi;margin:0;padding:0;background:transparent;border:0;border-radius:2cqi;cursor:pointer;touch-action:pan-y;--range-track:linear-gradient(90deg,var(--accent) 0%,var(--accent) var(--range-progress),var(--bg) var(--range-progress),var(--bg) 100%)}
    .detail-range input::-webkit-slider-runnable-track{height:4.2cqi;border-radius:3cqi;background:var(--range-track);box-shadow:inset 0 0 0 1px var(--detail-line)}
    .detail-range input::-webkit-slider-thumb{-webkit-appearance:none;appearance:none;width:7.1cqi;height:7.1cqi;margin-top:-1.45cqi;border:.6cqi solid var(--surface);border-radius:50%;background:var(--text);box-shadow:0 .4cqi 1.2cqi #0005;box-sizing:border-box}
    .detail-range input::-moz-range-track{height:4.2cqi;border-radius:3cqi;background:var(--range-track);box-shadow:inset 0 0 0 1px var(--detail-line)}
    .detail-range input::-moz-range-thumb{width:7.1cqi;height:7.1cqi;border:.6cqi solid var(--surface);border-radius:50%;background:var(--text);box-shadow:0 .4cqi 1.2cqi #0005;box-sizing:border-box}
    .detail-range input:focus-visible{outline:2px solid var(--accent);outline-offset:0}
    .detail-range input:disabled{opacity:.45;cursor:default}
    .range-ends{grid-column:1/-1;display:flex;justify-content:space-between;color:var(--muted);font-size:2.5cqi;line-height:1.2;margin-top:-1cqi}
    .detail-select{display:flex;flex-direction:column;gap:2cqi;font-weight:500}
    .detail-toggle,.detail-command{display:flex;width:100%;justify-content:flex-start;gap:2.5cqi;min-height:12.5cqi;padding:1.3cqi var(--control-inset,2cqi);box-sizing:border-box;background:transparent;border-radius:2cqi;text-align:left}
    .detail-action-icon{display:flex;align-items:center;justify-content:center;flex-shrink:0;width:9.2cqi;height:9.2cqi;border-radius:2.5cqi;background:var(--bg);color:var(--muted)}
    .detail-action-icon ha-icon{--mdc-icon-size:5cqi}
    .detail-action-text{display:flex;flex:1;min-width:0;flex-direction:column;gap:.7cqi;font-size:3.3cqi;font-weight:500;line-height:1.3}
    .detail-action-text small{font-size:2.7cqi;font-weight:400;color:var(--muted)}
    .detail-switch{flex-shrink:0;width:10cqi;height:5.8cqi;border-radius:4cqi;padding:.6cqi;background:var(--detail-line);box-sizing:border-box}
    .detail-switch:after{content:'';display:block;width:4.6cqi;height:4.6cqi;border-radius:50%;background:var(--text);transition:transform .12s ease}
    .detail-toggle[aria-pressed=true] .detail-switch{background:var(--accent)}
    .detail-toggle[aria-pressed=true] .detail-switch:after{transform:translateX(4.2cqi);background:var(--bg)}
    .detail-toggle[aria-pressed=true] .detail-action-icon{background:var(--active);color:var(--accent)}
    .detail-command>ha-icon{--mdc-icon-size:4.6cqi;color:var(--muted)}
    .detail-read{display:flex;align-items:center;justify-content:space-between;gap:2cqi;min-height:12.5cqi}
    .detail-read span{color:var(--muted)}.detail-read strong{font-size:4.2cqi;white-space:nowrap}
    .detail-color-title{display:flex;align-items:center;justify-content:space-between;margin-bottom:2.5cqi;font-weight:500}
    .detail-color-sample{width:7.1cqi;height:7.1cqi;border-radius:50%;border:.6cqi solid var(--surface);box-shadow:0 0 0 1px var(--detail-line)}
    .color-swatches{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:1.7cqi;margin-bottom:3.3cqi;padding:.5cqi 0}
    .color-swatches button{min-height:0;min-width:0;height:auto;aspect-ratio:1;padding:0;border:.6cqi solid var(--surface);border-radius:50%;background:var(--swatch);box-shadow:0 0 0 1px var(--detail-line)}
    .color-swatches button[aria-pressed=true]{outline:2px solid var(--text);outline-offset:1px}
    .detail-control[data-control-id=color] .detail-range+.detail-range{border-top:1px solid var(--detail-line);margin-top:2.5cqi;padding-top:2.5cqi}
    .detail-options{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1.7cqi}.detail-options[data-choice-count="3"]{grid-template-columns:repeat(3,minmax(0,1fr))}.detail-options[data-choice-count="1"]{grid-template-columns:1fr}.detail-options .detail-option{flex:1 1 calc(50% - 1.7cqi);min-width:0;min-height:11.7cqi;padding:2.3cqi 2.5cqi;background:var(--bg);border-radius:2.4cqi;justify-content:space-between;gap:1.5cqi;font-size:3.2cqi;text-align:left;--button-rest-bg:var(--bg)}
    .detail-option>span:first-child,.detail-select-trigger>span{min-width:0;overflow-wrap:anywhere;line-height:1.35}
    .choice-check{flex-shrink:0;width:4.2cqi;height:4.2cqi;border:1px solid var(--muted);border-radius:50%;display:inline-flex;align-items:center;justify-content:center;color:var(--state-accent,var(--accent))}
    .choice-check:after{content:'';width:2.1cqi;height:2.1cqi;background:currentColor;border-radius:50%;opacity:0}
    [aria-pressed=true]>.choice-check,[aria-selected=true]>.choice-check{border-color:currentColor;color:var(--selected-icon,var(--accent))}[aria-pressed=true]>.choice-check:after,[aria-selected=true]>.choice-check:after{opacity:1}
    .detail-select-trigger{display:flex;justify-content:space-between;text-align:left;gap:2cqi;width:100%;min-height:11.7cqi;padding:2.5cqi 3cqi;border-radius:2.4cqi;background:var(--bg);font-size:3.3cqi}.detail-select-trigger ha-icon{--mdc-icon-size:4.6cqi;color:var(--muted)}
    .detail-picker{position:absolute;inset:0;z-index:9;padding:3.3cqi;background:var(--bg);color:var(--text);display:flex;flex-direction:column;gap:2.5cqi}.detail-picker[hidden]{display:none}.detail-picker header{flex-shrink:0;gap:2.5cqi}.detail-picker>.device-summary{margin:0 0 .5cqi}.detail-picker-list{min-height:0;overflow:auto;overscroll-behavior:contain;touch-action:pan-y;display:flex;flex-direction:column;gap:2cqi;padding:1px 1px 2cqi;scrollbar-width:thin;scrollbar-color:var(--muted) transparent}
    .detail-picker-list button{flex-shrink:0;display:flex;justify-content:space-between;gap:3cqi;min-height:12.5cqi;padding:3cqi;border-radius:3cqi;text-align:left;background:var(--surface);font-size:3.5cqi}.detail-picker-list button>span:first-child{min-width:0;overflow-wrap:anywhere;line-height:1.4}
    @media(prefers-reduced-motion:reduce){.detail-switch:after{transition:none}}
  `;

    // These flags are HA's AlarmControlPanelEntityFeature values, not an Alarmo-specific API.
  const ALARM_MODES=[
    {action:'alarm_arm_home',feature:1,state:'armed_home',title:'Дома',hint:'Вы дома',icon:'mdi:home-outline'},
    {action:'alarm_arm_away',feature:2,state:'armed_away',title:'Ушёл',hint:'Никого нет дома',icon:'mdi:shield-lock-outline'},
    {action:'alarm_arm_night',feature:4,state:'armed_night',title:'Ночь',hint:'Ночной режим',icon:'mdi:weather-night'},
    {action:'alarm_arm_vacation',feature:32,state:'armed_vacation',title:'Отпуск',hint:'Охрана на время отъезда',icon:'mdi:bag-suitcase-outline'},
    {action:'alarm_arm_custom_bypass',feature:16,state:'armed_custom_bypass',title:'Особый',hint:'Охрана с исключением отдельных зон',icon:'mdi:shield-edit-outline'}
  ];
  const alarmModes=state=>ALARM_MODES.filter(m=>(Number(state?.attributes?.supported_features)||0)&m.feature);
  const alarmCodeRequired=(state,action)=>action==='alarm_disarm'?!!state?.attributes?.code_format:state?.attributes?.code_arm_required===true||!!state?.attributes?.code_format&&state?.attributes?.code_arm_required!==false;
  const alarmTransition=(state,expected)=>expected==='disarmed'?state==='disarming':state==='arming';
  function alarmResponse(promise){let timer;return Promise.race([promise,new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('alarm_response_timeout')),30000);})]).finally(()=>clearTimeout(timer));}
  const ALARM_UI={
    openAlarm(w){
      if(this.preview)return;this.open('security');applyWidgetVisualTheme(this.q('[data-overlay="security"]'),w,this.config);this.securityWidget=w;this.alarmView={widget:w,mode:null};this.alarmMessage='';
      this.q('[data-security-title]').textContent=widgetLabel(w,this._hass,this.config);this.refreshAlarmView();
    },
    refreshAlarmView(){
      if(!this.alarmView||this.q('[data-overlay="security"]')?.hidden)return;
      const w=this.alarmView.widget,state=this._hass?.states[w.entity],valid=isValid(state),modes=alarmModes(state),busy=!!this.alarmRequest;
      const stateChanged=this.alarmView.state!==state?.state,actualMode=modes.find(m=>m.state===state?.state)||modes.find(m=>m.state===this.alarmRequest?.expected);
      if(stateChanged&&actualMode)this.alarmView.mode=actualMode.action;
      if(!modes.some(m=>m.action===this.alarmView.mode))this.alarmView.mode=modes.find(m=>m.state===state?.state)?.action||modes.find(m=>m.state==='armed_away')?.action||modes[0]?.action;
      if(this.alarmView.state!==state?.state&&!busy)this.alarmMessage='';this.alarmView.state=state?.state;
      const transitioning=['arming','disarming','pending','triggered'].includes(state?.state),armed=valid&&state.state!=='disarmed';
      const selected=modes.find(m=>m.action===this.alarmView.mode),same=selected?.state===state?.state;
      const action=armed&&(same||transitioning||!selected)?'alarm_disarm':selected?.action;
      const canCancel=state?.state==='arming'&&busy&&this.alarmRequest.expected!=='disarmed';
      const tone=!valid?'offline':state.state==='triggered'||state.state==='pending'?'danger':transitioning?'waiting':armed?'armed':'idle';
      const status=valid?(ALARM_NAMES[state.state]?this.t(ALARM_NAMES[state.state]):state.state):this.t('Сигнализация недоступна');
      const hint=!valid?this.t('Проверьте связь с Home Assistant'):state.state==='disarmed'?this.t('Выберите режим охраны'):state.state==='arming'?this.t('Можно выйти из дома'):state.state==='pending'||state.state==='triggered'?this.t('Проверьте дом и снимите охрану'):this.t('Управление охраной');
      const symbol=tone==='danger'?'mdi:shield-alert-outline':armed?'mdi:shield-lock-outline':'mdi:shield-off-outline';
      const box=this.q('[data-security-content]');
      patchMarkup(box,`<div class="alarm-view${modes.length>3?' alarm-many-modes':''}"><section class="alarm-status" data-tone="${tone}" role="status"><div class="alarm-emblem">${widgetIcon(symbol)}</div><div><small>${esc(this.t('Состояние охраны'))}</small><strong>${esc(status)}</strong><span>${esc(hint)}</span></div></section><div class="alarm-mode-list" aria-label="${esc(this.t('Режим охраны'))}">${modes.map(m=>`<button data-alarm-mode="${m.action}" aria-pressed="${m.action===this.alarmView.mode}" ${!valid||busy||transitioning?'disabled':''}>${widgetIcon(m.icon)}<strong>${esc(this.t(m.title))}</strong></button>`).join('')}</div><p class="alarm-description">${esc(transitioning?this.t('Дождитесь изменения состояния или снимите охрану'):selected?this.t(selected.hint):this.t('Режимы охраны не включены'))}</p><div class="alarm-bottom"><p data-alarm-message role="status">${esc(this.alarmMessage||'')}</p><button class="alarm-primary" data-alarm-execute="${action||''}" ${!valid||busy&&!canCancel||!action?'disabled':''}>${widgetIcon(action==='alarm_disarm'?'mdi:shield-off-outline':'mdi:shield-check-outline')}<span>${esc(canCancel?this.t('Отменить постановку'):busy?this.t('Ожидание подтверждения…'):action==='alarm_disarm'?this.t('Снять с охраны'):this.t('Включить охрану'))}</span></button><small>${esc(action&&alarmCodeRequired(state,action)?this.t('Потребуется код доступа'):this.t('Код для этого действия не требуется'))}</small></div></div>`);
      box.querySelectorAll('[data-alarm-mode]').forEach(b=>b.onclick=()=>{if(this.alarmRequest)return;this.alarmView.mode=b.dataset.alarmMode;this.alarmMessage='';this.lastTouch=Date.now();this.refreshAlarmView();});
      box.querySelector('[data-alarm-execute]').onclick=e=>this.chooseAlarmAction(e.currentTarget.dataset.alarmExecute);
    },
    chooseAlarmAction(action){
      if(this.preview||!this.alarmView)return;
      const w=this.alarmView.widget,state=this._hass?.states[w.entity];if(!isValid(state)||!Object.hasOwn(ALARM_ACTIONS,action))return;
      if(this.alarmRequest){if(action==='alarm_disarm'&&state.state==='arming'&&this.alarmRequest.expected!=='disarmed')this.alarmRequest=null;else return;}
      if(action!=='alarm_disarm'&&!alarmModes(state).some(m=>m.action===action))return;
      if(alarmCodeRequired(state,action)){this.openKeypad({...w,alarm_action:action},w);return;}
      this.sendAlarmAction(w,action);
    },
    openKeypad(w,returnTo=null){
      if(this.preview)return;this.open('security');applyWidgetVisualTheme(this.q('[data-overlay="security"]'),w,this.config);this.securityWidget=w;this.alarmReturn=returnTo;
      this.q('[data-security-title]').textContent=widgetLabel(w,this._hass,this.config);
      const textCode=this._hass?.states[w.entity]?.attributes?.code_format==='text';
      const action=Object.hasOwn(ALARM_ACTIONS,w.alarm_action)?w.alarm_action:'alarm_disarm',box=this.q('[data-security-content]');
      box.innerHTML=`<div class="pin-entry alarm-pin"><div class="pin-heading"><span>${widgetIcon('mdi:lock-outline')}</span><div><strong>${esc(this.t('Код доступа'))}</strong><small>${esc(w.entity?.startsWith('alarm_control_panel.')?this.t(ALARM_ACTIONS[action].title):this.t('Подтвердите действие'))}</small></div></div><input type="password" ${textCode?'inputmode="text"':'readonly inputmode="none"'} maxlength="${textCode?64:12}" autocomplete="off" aria-label="${esc(this.t('Код'))}" placeholder="${esc(this.t('Введите код'))}"><p data-pin-status role="status">${esc(this.t(w.entity?.startsWith('script.')?'Код проверяет сценарий HA':'Код проверяет сигнализация'))}</p><div class="pin-pad">${['1','2','3','4','5','6','7','8','9','C','0','⌫'].map(d=>`<button data-digit="${d}" aria-label="${esc(d==='C'?this.t('Очистить'):d==='⌫'?this.t('Удалить цифру'):d)}">${d==='C'?this.t('Сброс'):d}</button>`).join('')}</div><button class="wide" data-pin-submit>${esc(w.entity?.startsWith('alarm_control_panel.')?this.t(ALARM_ACTIONS[action].title):this.t('Подтвердить'))}</button></div>`;
      const input=box.querySelector('input'),status=box.querySelector('[data-pin-status]');
      const digit=d=>{if(input.disabled)return;input.value=d==='C'?'':d==='⌫'?input.value.slice(0,-1):(input.value+d).slice(0,textCode?64:12);status.textContent=this.t(w.entity?.startsWith('script.')?'Код проверяет сценарий HA':'Код проверяет сигнализация');delete status.dataset.valid;this.lastTouch=Date.now();this.refreshKeypadControls();};
      input.oninput=()=>{if(!textCode)input.value=input.value.replace(/\D/g,'').slice(0,12);this.lastTouch=Date.now();this.refreshKeypadControls();};
      box.querySelectorAll('[data-digit]').forEach(b=>b.onclick=()=>digit(b.dataset.digit));
      box.querySelector('[data-pin-submit]').onclick=()=>this.submitPin(w);
      input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();this.submitPin(w);}else if(!textCode&&/^\d$/.test(e.key)){e.preventDefault();digit(e.key);}else if(!textCode&&['Backspace','Delete'].includes(e.key)){e.preventDefault();digit(e.key==='Delete'?'C':'⌫');}};
      this.pinTouched=Date.now();this.refreshKeypadControls();
    },
    refreshKeypadControls(){
      const box=this.q('.pin-entry'),input=box?.querySelector('input'),submit=box?.querySelector('[data-pin-submit]');if(!input||!submit)return;
      submit.dataset.readyLabel=submit.dataset.readyLabel||submit.textContent;submit.disabled=input.disabled||!input.value.length;submit.textContent=input.disabled?this.t('Проверка…'):submit.dataset.readyLabel;
      box.setAttribute('aria-busy',String(input.disabled));box.querySelectorAll('[data-digit]').forEach(b=>b.disabled=input.disabled);
    },
    async submitPin(w){
      if(!this.online||this.preview)return;const box=this.q('[data-security-content]'),input=box.querySelector('input'),status=box.querySelector('[data-pin-status]');if(!input||input.disabled)return;
      delete status.dataset.valid;
      if(!/^(script|alarm_control_panel)\.[a-z0-9_]+$/.test(w.entity||'')){status.textContent=this.t('Выберите сигнализацию или сценарий в конструкторе');return;}
      const textCode=this._hass?.states[w.entity]?.attributes?.code_format==='text';
      if(textCode?!input.value||input.value.length>64:!/^\d{1,12}$/.test(input.value)){status.textContent=this.t(textCode?'Введите код':'Введите цифровой код');return;}
      const code=input.value;input.value='';input.disabled=true;this.refreshKeypadControls();
      if(w.entity.startsWith('alarm_control_panel.')){await this.sendAlarmAction(w,Object.hasOwn(ALARM_ACTIONS,w.alarm_action)?w.alarm_action:'alarm_disarm',code);return;}
      const token=this.securityToken;status.textContent=this.t('Проверка…');
      try{const result=await alarmResponse(this._hass.callWS({type:'call_service',domain:'script',service:w.entity.split('.')[1],service_data:{code},return_response:true}));if(token!==this.securityToken)return;const valid=result?.response?.valid;if(typeof valid!=='boolean')throw new Error('response_format');status.textContent=this.t(valid?'Код принят':'Неверный код');status.dataset.valid=String(valid);}
      catch(e){if(token===this.securityToken)status.textContent=this.t(e.message==='response_format'?'Сценарий должен вернуть valid: true или valid: false':e.message==='alarm_response_timeout'?'Ответ не получен. Проверьте результат в HA.':'Не удалось проверить код или выполнить команду');}
      finally{if(token===this.securityToken){input.disabled=false;this.refreshKeypadControls();}}
    },
    async sendAlarmAction(w,action,code){
      if(!this.online||this.preview||this.alarmRequest||!Object.hasOwn(ALARM_ACTIONS,action))return;
      const state=this._hass?.states[w.entity],status=this.q('[data-pin-status]'),input=this.q('.pin-entry input');
      const message=text=>{this.alarmMessage=text;if(status)status.textContent=text;this.refreshAlarmView();};
      if(!isValid(state)){message(this.t('Сигнализация недоступна'));if(input)input.disabled=false;this.refreshKeypadControls();return;}
      if(state.state===ALARM_ACTIONS[action].state){message(this.t(ALARM_NAMES[state.state]));if(input)input.disabled=false;this.refreshKeypadControls();return;}
      if(action!=='alarm_disarm'&&!alarmModes(state).some(m=>m.action===action)){message(this.t('Этот режим не поддерживается сигнализацией'));if(input)input.disabled=false;this.refreshKeypadControls();return;}
      const token=this.securityToken,request={entity:w.entity,expected:ALARM_ACTIONS[action].state,deadline:Date.now()+30000,token,transition:false};this.alarmRequest=request;
      if(input)input.disabled=true;this.refreshKeypadControls();message(this.t('Ожидание состояния сигнализации…'));
      try{await this._hass.callService('alarm_control_panel',action,{entity_id:w.entity,...(code===undefined?{}:{code})});if(token===this.securityToken&&this.alarmRequest===request)this.refreshAlarmStatus();}
      catch(_){if(token!==this.securityToken||this.alarmRequest!==request)return;this.alarmRequest=null;if(input)input.disabled=false;this.refreshKeypadControls();message(this.t('Команда не выполнена. Проверьте код и доступ.'));}
    },
    refreshAlarmStatus(){
      const r=this.alarmRequest;if(!r||r.token!==this.securityToken)return;
      const status=this.q('[data-pin-status]'),input=this.q('.pin-entry input'),state=this._hass?.states[r.entity]?.state;
      let text,valid=false;
      if(state===r.expected){text=this.t(ALARM_NAMES[state]);valid=true;}
      else if(alarmTransition(state,r.expected)){r.transition=true;r.deadline=Date.now()+30000;this.lastTouch=Date.now();text=this.t(ALARM_NAMES[state]);}
      else if(['unknown','unavailable'].includes(state)||!state){text=this.t('Сигнализация недоступна');}
      else if(r.transition){text=this.t('Операция прервана. Проверьте состояние в HA.');}
      else if(Date.now()>r.deadline){text=this.t('Нет подтверждения. Проверьте код и состояние в HA.');}
      if(!text)return;
      this.alarmMessage=text;if(status){status.textContent=text;if(valid)status.dataset.valid='true';else delete status.dataset.valid;}
      if(!alarmTransition(state,r.expected)){this.alarmRequest=null;if(input)input.disabled=false;}
      this.refreshKeypadControls();this.refreshAlarmView();
    }
  };
  const ALARM_UI_CSS=`
    .security-overlay [data-security-content]{overflow:auto}.alarm-view{min-height:100%;display:flex;flex-direction:column;gap:2.5cqi;padding-top:1cqi}.alarm-status{display:flex;align-items:center;gap:3.5cqi;padding:4cqi 2.5cqi;flex:1;min-height:27cqi}.alarm-emblem{width:15cqi;height:15cqi;border-radius:50%;display:flex;align-items:center;justify-content:center;flex-shrink:0;background:var(--surface);color:var(--muted)}.alarm-emblem ha-icon{--mdc-icon-size:8cqi}.alarm-status>div:last-child{min-width:0;display:flex;flex-direction:column;gap:1.6cqi}.alarm-status small{font-size:2.6cqi;letter-spacing:.035em}.alarm-status strong{font-size:5.4cqi;line-height:1.15;font-weight:600}.alarm-status span{font-size:3.1cqi;color:var(--muted);line-height:1.4}.alarm-status[data-tone=idle] .alarm-emblem{background:var(--surface);color:var(--text)}.alarm-status[data-tone=armed] .alarm-emblem{background:var(--active);color:var(--accent)}.alarm-status[data-tone=waiting] .alarm-emblem{background:var(--active);color:var(--accent)}.alarm-status[data-tone=danger] .alarm-emblem{background:#5d2028;color:#ffc2c5}
    .alarm-mode-list{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:2cqi}.alarm-mode-list button{min-width:0;min-height:18cqi;flex-direction:column;gap:1.7cqi;border:1px solid transparent;padding:2.5cqi 1cqi;background:var(--surface);color:var(--muted);border-radius:3cqi}.alarm-mode-list button ha-icon{--mdc-icon-size:6cqi}.alarm-mode-list button strong{font-size:3.6cqi;font-weight:500}.alarm-mode-list button[aria-pressed=true]{border-color:var(--accent);color:var(--accent);background:var(--active)}.alarm-description{font-size:3cqi;line-height:1.4;margin:0;color:var(--muted);text-align:center;min-height:4.2cqi}.alarm-bottom{display:flex;flex-direction:column;gap:1.8cqi;margin-top:auto;padding-bottom:.5cqi;text-align:center}.alarm-bottom p{margin:0;min-height:4cqi;font-size:2.9cqi;line-height:1.3;color:var(--muted)}.alarm-primary{width:100%;min-height:12cqi;padding:2cqi 3cqi;font-size:4cqi;font-weight:600;background:var(--accent);color:var(--bg)}.alarm-primary ha-icon{--mdc-icon-size:5cqi}.alarm-bottom>small{font-size:2.6cqi}
    .pin-entry.alarm-pin{padding:1.5cqi 1cqi .5cqi;gap:1.8cqi;height:100%;min-height:75cqi}.pin-heading{display:flex;align-items:center;gap:2.5cqi;width:100%;margin-bottom:1cqi}.pin-heading>span{display:flex;align-items:center;justify-content:center;width:10cqi;height:10cqi;background:var(--surface);border-radius:2.5cqi;color:var(--accent);flex-shrink:0}.pin-heading>span ha-icon{--mdc-icon-size:5.5cqi}.pin-heading>div{display:flex;flex-direction:column;gap:1cqi}.pin-heading strong{font-size:4.6cqi;font-weight:600}.pin-heading small{font-size:2.8cqi}.alarm-pin input{width:100%;height:11.2cqi;padding:1.5cqi 3cqi;font-size:5.4cqi;border:1px solid var(--muted);border-radius:2.8cqi;background:var(--surface);color:var(--text);flex-shrink:0}.alarm-pin input::placeholder{letter-spacing:0;font-size:3.5cqi;color:var(--muted)}.alarm-pin p{font-size:2.8cqi;min-height:3.6cqi;line-height:1.3;text-align:center}.alarm-pin .pin-pad{gap:1.6cqi;min-height:36cqi}.alarm-pin .pin-pad button{min-height:8.7cqi;font-size:5cqi;border-radius:2.5cqi}.alarm-pin .pin-pad [data-digit=C]{font-size:2.9cqi;color:var(--muted)}.alarm-pin .pin-pad [data-digit="⌫"]{color:var(--muted)}.alarm-pin>[data-pin-submit]{min-height:10.8cqi;font-size:3.8cqi;border-radius:2.8cqi;flex-shrink:0}.alarm-pin:has(input[inputmode=text]) .pin-pad{display:none}
    .pin-entry.alarm-pin{min-height:0;gap:1.3cqi;padding:.5cqi 1cqi}.pin-heading{margin-bottom:.5cqi}.pin-heading>span{width:8cqi;height:8cqi}.pin-heading strong{font-size:4.2cqi}.alarm-pin input{height:10cqi}.alarm-pin p{min-height:3cqi}.alarm-pin .pin-pad{min-height:0;grid-template-rows:repeat(4,minmax(0,1fr))}.alarm-pin .pin-pad button{min-height:0}.alarm-pin>[data-pin-submit]{min-height:10cqi}
    .alarm-many-modes{gap:1.7cqi}.alarm-many-modes .alarm-status{min-height:18cqi;padding:1.6cqi 2.5cqi}.alarm-many-modes .alarm-status strong{font-size:4.8cqi}.alarm-many-modes .alarm-mode-list button{min-height:12.5cqi;padding:1.2cqi;gap:.8cqi}.alarm-many-modes .alarm-mode-list button ha-icon{--mdc-icon-size:4.8cqi}.alarm-many-modes .alarm-mode-list button strong{font-size:3.1cqi}
  `;

    function openAndroidSetup(editor){
    const t=editor.t.bind(editor);
    if(editor.provisionDialog?.open)return;
    const dialog=document.createElement('dialog');dialog.className='android-setup';editor.provisionDialog=dialog;
    dialog.innerHTML=`<style>${PROVISION_CSS}</style><div class="setup-head"><strong>${esc(t("Android-панель"))}</strong><button data-setup-close>${esc(t("Закрыть"))}</button></div><div class="setup-body"><p>${esc(t("Проверка подключится к указанному IP по ADB и прочитает сведения об Android. Установка начнётся только отдельной кнопкой."))}</p><label class="field">${esc(t("Сохранённые панели"))}<select data-saved><option value="">${esc(t("Новая панель"))}</option></select></label><label class="field">${esc(t("Название"))}<input data-name maxlength="80" required></label><div class="fields-2"><label class="field">${esc(t("IP панели"))}<input data-host required autocomplete="off" placeholder="${esc(t("IP из настроек Android"))}"></label><label class="field">${esc(t("Порт ADB"))}<input data-port type="number" min="1" max="65535" step="1" value="5555" required></label></div><label class="field">${esc(t("Адрес дашборда на панели"))}<input data-url type="url" required spellcheck="false"></label><label class="check"><input type="checkbox" data-full checked> ${esc(t("Настроить полный киоск — назначить приложение владельцем устройства"))}</label><p class="hint">${esc(t("Это выделенная Android-панель с включённой отладкой по сети. Если Android попросит разрешить подключение, подтвердите его на самой панели. Режим Wireless debugging с кодом сопряжения пока не поддерживается."))}</p><div class="setup-info" data-device hidden></div><div class="setup-actions"><button data-probe>${esc(t("Проверить подключение"))}</button><button data-install class="primary" disabled>${esc(t("Установить приложение и киоск"))}</button></div><div data-result role="status" aria-live="polite"></div><details><summary>${esc(t("Что изменит установка"))}</summary><ol><li>${esc(t("Проверит, что по IP находится то же устройство и Android не старше требований приложения."))}</li><li>${esc(t("Скопирует APK из интеграции и установит его с сохранением данных."))}</li><li>${esc(t("По выбранному флажку назначит приложение владельцем устройства, если это разрешает Android."))}</li><li>${esc(t("Передаст адрес дашборда и запросит включение защиты; запустит приложение."))}</li><li>${esc(t("Удалит временный APK и сохранит IP, название и адрес в настройках интеграции."))}</li></ol><p>${esc(t("PIN создаётся на панели при первом запуске. Вход в HA — там же. Мастер не удаляет учётные записи, не выполняет сброс, не меняет существующий PIN и не отключает отладку. Установка приложения не отменяется стрелками редактора макета."))}</p></details></div>`;
    editor.shadowRoot.append(dialog);dialog.showModal();
    const q=s=>dialog.querySelector(s);let busy=false,probe=null,saved=[],selectedKey='',touched=false,dirty=false;
    q('[data-name]').value=editor.draft?.room||editor._config?.room||t("Панель");
    const current=new URL(window.location.href);current.search='';current.hash='';q('[data-url]').value=current.href;
    const admin=!!editor._hass?.user?.is_admin;
    const message=text=>q('[data-result]').textContent=text;
    const defaults={name:q('[data-name]').value,host:'',port:5555,url:current.href,full_kiosk:true};
    const draftKey='hmi_panel.android_setup.v1:'+String(editor._hass?.user?.id||'')+':'+current.pathname;
    const panelKey=p=>p.host+'|'+p.port;
    const fields=()=>({name:q('[data-name]').value.trim(),host:q('[data-host]').value.trim(),port:Number(q('[data-port]').value),url:q('[data-url]').value.trim(),full_kiosk:q('[data-full]').checked});
    function safeDraftUrl(value){try{const u=new URL(value);return ['http:','https:'].includes(u.protocol)&&!u.username&&!u.password&&!/\s/.test(value)&&![...u.searchParams.keys()].some(k=>['auth','token','access_token','password','code'].includes(k.toLowerCase()));}catch(_){return false;}}
    function fill(p){q('[data-name]').value=p.name??defaults.name;q('[data-host]').value=p.host??'';q('[data-port]').value=p.port??5555;q('[data-url]').value=p.url??defaults.url;q('[data-full]').checked=p.full_kiosk!==false;}
    function remember(){if(!admin)return;const p=fields();p.name=p.name.slice(0,80);p.host=/^[\da-fA-F:.]{0,64}$/.test(p.host)?p.host:'';if(!safeDraftUrl(p.url))p.url='';try{localStorage.setItem(draftKey,JSON.stringify({...p,selectedKey,dirty}));q('[data-draft-status]').textContent=t('Введённые поля запоминаются в этом браузере.');}catch(_){q('[data-draft-status]').textContent=t('Браузер не сохранил черновик. Используйте «Сохранить настройки».');}}
    let restored=false;
    if(admin)try{const p=JSON.parse(localStorage.getItem(draftKey));if(p&&typeof p.name==='string'&&typeof p.host==='string'&&typeof p.url==='string'&&(p.url===''||safeDraftUrl(p.url))){fill(p);selectedKey=typeof p.selectedKey==='string'?p.selectedKey:'';dirty=p.dirty!==false;restored=true;}}catch(_){}
    const saveButton=document.createElement('button');saveButton.dataset.savePanel='';saveButton.textContent=t('Сохранить настройки');q('.setup-actions').prepend(saveButton);
    const hint=document.createElement('p');hint.className='hint';hint.dataset.draftStatus='';hint.textContent=t('Сохранение настроек в HA не устанавливает приложение и не меняет Android.');q('.setup-actions').after(hint);
    function buttons(){saveButton.disabled=busy||!admin;q('[data-probe]').disabled=busy||!admin;q('[data-install]').disabled=busy||!admin||!probe||probe.device.sdk<26;q('[data-setup-close]').disabled=busy;dialog.querySelectorAll('input,select').forEach(input=>input.disabled=busy||!admin);}
    function resetProbe(){probe=null;q('[data-device]').hidden=true;buttons();}
    function showResult(result){message([t(result.message||''),...(result.steps||[]).map(step=>'✓ '+t(step)),t(result.storage_warning||'')].filter(Boolean).join('\n'));}
    async function call(action,data={}){if(!editor._hass?.callWS)throw Error(t("Нужна установленная и включённая интеграция Home Panel."));return editor._hass.callWS({type:'hmi_panel/manage_panel',action,...data});}
    async function loadSaved(preferKey){try{const result=await call('list');if(!dialog.isConnected)return;if(!result.ok)throw Error(result.message||'');saved=result.panels||[];if(preferKey!==undefined)selectedKey=preferKey;if(!restored&&!touched&&preferKey===undefined){const matches=saved.filter(p=>p.url===current.href);if(matches.length===1)selectedKey=panelKey(matches[0]);}q('[data-saved]').innerHTML=ownedHtml("<option value=\"\">Новая панель</option>",key=>t(key))+saved.map(p=>`<option value="${esc(panelKey(p))}">${esc(p.name||t("Панель"))} · ${esc(p.host)}</option>`).join('');const item=saved.find(p=>panelKey(p)===selectedKey);q('[data-saved]').value=item?selectedKey:'';if(item&&!touched&&!dirty)fill(item);remember();}catch(error){if(!busy)message(t("Мастер доступен после установки и включения интеграции Home Panel. ")+(error.message||''));}}
    q('[data-saved]').onchange=e=>{selectedKey=e.target.value;const item=saved.find(p=>panelKey(p)===selectedKey);fill(item||defaults);touched=true;dirty=!item;resetProbe();remember();};
    for(const selector of ['[data-name]','[data-host]','[data-port]','[data-url]','[data-full]'])q(selector).addEventListener('input',()=>{touched=true;dirty=true;if(selector==='[data-host]'||selector==='[data-port]')resetProbe();remember();});
    q('[data-setup-close]').onclick=()=>{if(!busy){remember();dialog.close();dialog.remove();editor.provisionDialog=null;}};
    dialog.addEventListener('cancel',e=>{e.preventDefault();q('[data-setup-close]').click();});
    saveButton.onclick=async()=>{
      if(!['[data-name]','[data-host]','[data-port]','[data-url]'].every(s=>q(s).reportValidity()))return;
      busy=true;buttons();message(t('Сохраняю настройки панели…'));
      try{const result=await call('save',fields());if(!dialog.isConnected)return;if(!result.ok){showResult(result);return;}selectedKey=panelKey(result.panel);fill(result.panel);dirty=false;remember();await loadSaved(selectedKey);message(t('Настройки сохранены в HA. Для применения на Android нажмите «Установить приложение и киоск».'));}
      catch(error){message(t('Не удалось сохранить настройки панели в HA. Попробуйте ещё раз.')+' '+(error.message||''));}finally{busy=false;buttons();}
    };
    q('[data-probe]').onclick=async()=>{
      if(!q('[data-host]').reportValidity()||!q('[data-port]').reportValidity())return;
      busy=true;probe=null;buttons();message(t("Подключаюсь к Android. При запросе подтвердите отладку на панели…"));
      try{const result=await call('probe',{host:q('[data-host]').value.trim(),port:Number(q('[data-port]').value)});if(!dialog.isConnected)return;if(!result.ok){showResult(result);return;}probe=result;const d=result.device;q('[data-device]').hidden=false;q('[data-device]').innerHTML=`<strong>${esc(d.manufacturer)} ${esc(d.model)}</strong><p>Android ${esc(d.android)} · SDK ${esc(d.sdk)}<br>${esc(t("Установленное приложение:"))} ${esc(d.installed_version||t("нет"))}<br>${esc(t("Владелец устройства:"))} ${esc(d.device_owner||t("не назначен"))}</p>`;message(d.sdk<26?t("Нужен Android 8 или новее."):t("Подключение проверено. Теперь можно установить приложение. Проверка действует 5 минут."));}
      catch(error){message(t("Не удалось выполнить проверку: ")+(error.message||t("проверьте интеграцию и связь с HA")));}finally{busy=false;buttons();}
    };
    q('[data-install]').onclick=async()=>{
      if(!probe||!q('[data-url]').reportValidity()||!q('[data-name]').reportValidity())return;
      const token=probe.probe_token;probe=null;busy=true;buttons();message(t("Устанавливаю приложение. Дождитесь результата; закрытие страницы не прервёт начатую установку."));
      try{const result=await call('install',{...fields(),probe_token:token});if(!dialog.isConnected)return;showResult(result);if(result.ok){selectedKey=panelKey(fields());dirty=!!result.storage_warning;remember();message(q('[data-result]').textContent+'\n\n'+(result.pin_needed?t("На панели создайте PIN из 4 цифр, затем войдите в HA."):t("Прежний PIN сохранён. Проверьте открытый экран на панели."))+t("\nПосле настройки проверьте автозапуск перезагрузкой панели."));await loadSaved(selectedKey);}}
      catch(error){message(t("HA не вернул результат. Приложение могло установиться частично. Сначала выполните проверку подключения."));}finally{busy=false;buttons();}
    };
    buttons();if(admin)loadSaved();else message(t("Настройка Android-панелей доступна только администратору Home Assistant."));
  }
  const PROVISION_CSS=`.android-setup{color-scheme:dark;background:#17212b;color:#edf2f7;border:1px solid #526273;border-radius:16px;width:min(760px,calc(100vw - 24px));max-height:calc(100dvh - 24px);padding:0;font:15px/1.6 system-ui,sans-serif}.android-setup::backdrop{background:#060b13cc}.setup-head{display:flex;justify-content:space-between;align-items:center;padding:16px 20px;border-bottom:1px solid #394754}.setup-head strong{font-size:21px}.setup-body{padding:12px 20px 24px}.setup-body>p{margin:8px 0 20px}.setup-actions{display:flex;flex-wrap:wrap;gap:10px;margin:18px 0}.setup-info{overflow-wrap:anywhere;background:#101820;border:1px solid #435363;border-radius:10px;padding:14px}.setup-info p{margin:5px 0}.setup-body [data-result]{white-space:pre-wrap;overflow-wrap:anywhere;color:#f4c393;margin:16px 0}.setup-body details{border-top:1px solid #394754;padding-top:14px;color:#b6c6d6;font-size:13px}.setup-body summary{cursor:pointer;font-size:14px}.android-setup .field{display:flex;flex-direction:column;gap:6px;margin:12px 0;color:#c4d2e0}.android-setup input,.android-setup select{background:#101820;color:#edf2f7;border:1px solid #526273;border-radius:7px;padding:10px;font:inherit;min-width:0;width:100%}.android-setup input[type=checkbox]{width:auto}.android-setup button{font:inherit;border:1px solid #526273;background:#263544;color:#edf2f7;border-radius:8px;padding:10px 14px;cursor:pointer}.android-setup button:disabled{opacity:.4;cursor:default}.android-setup .primary{background:#f4b679;color:#211b14;border-color:#f4b679}.android-setup .check{display:flex;gap:10px;align-items:flex-start;margin:16px 0}.android-setup .hint{font-size:13px;color:#9fb2c6}.android-setup .fields-2{display:grid;grid-template-columns:2fr 1fr;gap:12px}.android-trigger{font-size:12px!important}@media(max-width:760px){.android-setup{width:calc(100vw - 12px);max-height:calc(100dvh - 12px)}.android-setup .setup-actions button{width:100%}.topbar{flex-wrap:wrap}}`;

  class HmiRoomPanel extends HTMLElement {
    static get version(){return '0.8.0';}
    get updateBlocked(){
      return !!(this.busy||this.targets.size||this.gesture||this.alarmRequest||this.clockPreview||this.nightBlank||
        this.q('[data-overlay]:not([hidden])')||this.currentPage?.kind==='menu'||
        (!this.preview&&Date.now()-this.lastTouch<2000));
    }
    constructor() {
      super(); this.attachShadow({mode:'open'}); this.lastTouch=Date.now(); this.clockPreview=false; this.clockShown=false; this.busy=false;
      this.targets=new Map();this.completed=new Map();this.epoch=0;
      this.onNativeAdmin=()=>this.open('settings'); this.onNativeState=()=>{this.refreshNativeState();this.applyBrightness(true);};
      this.onNativeWake=()=>{
        if(this.preview||!this.config)return;
        this.gesture=null;this.lastTouch=this.wokeAt=Date.now();this.clockPreview=false;
        this.setClock(false);this.applyBrightness(true);
      };
      this.onSleepFailed=()=>{
        if(!this.nightBlank)return;
        this.nightBlank=false;this.q('.clock')?.classList.remove('screen-off');
        this.notice(this.t("Не удалось выключить экран. Оставлены часы."));
      };
      this.shadowRoot.addEventListener('pointerdown',e=>{this.swipeClickPending=false;if(this.preview)return;if(this.clockShown){this.clockPreview=false;this.lastTouch=Date.now();this.wokeAt=Date.now();this.setClock(false);e.preventDefault();e.stopImmediatePropagation();}else this.lastTouch=Date.now();},true);
      this.shadowRoot.addEventListener('click',e=>{if(this.preview||this.swipeClickPending||Date.now()-(this.wokeAt||0)<450){this.swipeClickPending=false;e.preventDefault();e.stopImmediatePropagation();}},true);
      this.shadowRoot.addEventListener('pointerdown',e=>this.beginSwipe(e),true);
      this.shadowRoot.addEventListener('pointermove',e=>this.moveSwipe(e),{capture:true,passive:false});
      this.shadowRoot.addEventListener('pointerup',e=>this.endSwipe(e),true);
      this.shadowRoot.addEventListener('pointercancel',()=>this.gesture=null,true);
    }
    static getConfigElement(){return document.createElement('hmi-room-panel-editor');}
    static getStubConfig(hass){return panelTemplate('climate-comfort',tr({},hass,'Новая комната'));}
    get preview(){return !!this._preview;}
    set preview(value){const changed=this._preview!==!!value;this._preview=!!value;if(changed&&this.config){this.build();this.update();}}
    setConfig(config) {
      this.resetCommands();
      const legacy=!config.widgets&&['heating','temperature','humidity','co2','voc','nightlight','humidifier','window'].every(key=>/^[a-z_]+\.[a-z0-9_]+$/.test(config[key]||''));
      this.config={room:this.t("Комната"),night_start:'00:00',night_end:'08:00',idle_seconds:60,...config};
      this.config.pages=normalizePages(config.pages||[],this.config);this.activePage='main';this.menuHistory=[];
      if(config.widgets)this.config.widgets=splitHeaderWidgets(config.widgets,this.config);
      else if(!legacy||this.config.pages.length){this.config.widgets=initialWidgets(this.config);if(config.design||config.theme)applyDesign(this.config,config.design||'calm',config.theme||'dark');}
      if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(this.config.night_start)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(this.config.night_end))throw new Error(this.t("Укажите время в формате ЧЧ:ММ"));
      new Intl.DateTimeFormat(localeFor(this.config,this._hass),{timeZone:timezoneFor(this.config,this._hass)});
      this.config.idle_seconds=clamp(finite(this.config.idle_seconds,60),10,3600);
      this.build(); if(this._hass) this.update(); if(this.isConnected)this.tick();
    }
    set hass(hass) {
      const before=this._language;this.sourceHass=hass;this.syncConnection();
      if(this.config){if(before&&before!==languageFor(this.config,hass)){this.close();this.build();}this.update();}
    }
    get online(){const h=this.sourceHass;return !!h&&h.connected!==false&&h.connection?.connected!==false;}
    resetCommands(){
      this.epoch++;this.targets.clear();this.completed.clear();this.serviceQueue=null;this.busy=false;
    }
    syncConnection(){
      const h=this.sourceHass,offline=!!h&&!this.online;
      if(offline!==!!this.offline){
        this.resetCommands();this.offline=offline;
        if(offline&&this.q('.screen')&&(this.deviceDetails||this.securityWidget||this.alarmView))this.close();
      }
      // Preserve names while discarding old readings, alarm state and device attributes.
      this._hass=offline?{...h,states:new Proxy({}, {get:(_,id)=>{
        const s=h.states?.[id];return s?{entity_id:id,state:'unavailable',attributes:{friendly_name:s.attributes?.friendly_name}}:undefined;
      }})}:h;
    }
    runtimeConfig(){return {...this.config,_offline:this.offline,_targets:this.targets,_completed:this.completed};}
    clockReading(){
      if(this.config.temperature)return this.number('temperature',1);
      const w=this.config.widgets?.find(w=>w.type==='thermostat'&&w.visible&&w.entity);
      const temp=this._hass?.states?.[w?.temperature_entity],heat=this._hass?.states?.[w?.entity];
      const n=w?.temperature_entity?(isValid(temp)?temp.state:null):isValid(heat)?heat.attributes.current_temperature:null;
      return isNumber(n)?formatNumber(n,1,this.config,this._hass):'—';
    }
    applyBrightness(force=false){
      if(this.preview||!this.config||!this.isConnected||!window.HmiKiosk?.setBrightness)return;
      const value=panelBrightness(this.config,this.clockShown)/100;
      if(!force&&value===this.appliedBrightness)return;
      try{window.HmiKiosk.setBrightness(value);this.appliedBrightness=value;}catch(_){}
    }
    t(key,values){return tr(this.config,this._hass,key,values);}
    getCardSize() {return 8;}
    connectedCallback() {
      this.timer=setInterval(()=>this.tick(),1000);
      window.addEventListener('hmi-admin',this.onNativeAdmin); window.addEventListener('hmi-kiosk-state',this.onNativeState);
      window.addEventListener('hmi-kiosk-wake',this.onNativeWake);
      window.addEventListener('hmi-kiosk-sleep-failed',this.onSleepFailed);
      this.ensureDialog(); this.tick(); this.refreshNativeState();
    }
    disconnectedCallback(){clearInterval(this.timer);this.resetCommands();this.appliedBrightness=null;window.removeEventListener('hmi-admin',this.onNativeAdmin);window.removeEventListener('hmi-kiosk-state',this.onNativeState);window.removeEventListener('hmi-kiosk-wake',this.onNativeWake);window.removeEventListener('hmi-kiosk-sleep-failed',this.onSleepFailed);this.shadowRoot.querySelector('dialog')?.close();}
    ensureDialog(){const d=this.shadowRoot.querySelector('dialog');if(d&&this.isConnected&&!d.open){try{d.showModal();}catch(_){requestAnimationFrame(()=>this.ensureDialog());}}}
    q(s){return this.shadowRoot.querySelector(s);}
    all(s){return this.shadowRoot.querySelectorAll(s);}
    build(){
      this.deviceDetails=null;this.deviceDrafts={};this._language=languageFor(this.config,this._hass);this.lang=this._language;
      const android=!this.preview&&/Android|HmiKiosk/.test(navigator.userAgent);
      this.shadowRoot.innerHTML=`<style>${CSS}${GRID_CSS}${VISUAL_UI_CSS}${THRESHOLD_CSS}</style>${android?ownedHtml("<dialog aria-label=\"Панель умного дома\">",key=>this.t(key)):'<div class="desktop">'}<main class="screen"><div class="legacy-main">
        <header><div><strong class="room"></strong><small>${esc(this.t("Климат и комфорт"))}</small></div><button class="icon" data-settings aria-label="${esc(this.t("Служебное меню"))}">${icon('settings')}</button></header>
        <section class="thermostat"><span class="muted current-label">${esc(this.t("Сейчас в комнате"))}</span><div class="temperature"><span data-current>—</span><small data-temperature-unit>°C</small></div><div class="adjust"><button data-step="-1" aria-label="${esc(this.t("Уменьшить температуру"))}">${icon('minus')}</button><div><small>${esc(this.t("Желаемая"))}</small><strong data-target>—</strong></div><button data-step="1" aria-label="${esc(this.t("Увеличить температуру"))}">${icon('plus')}</button></div></section>
        <section class="air"><div><small>${esc(this.t("Влажность"))}</small><strong><span data-humidity>—</span><em data-unit="humidity">%</em></strong></div><div><small>CO₂</small><strong><span data-co2>—</span><em data-unit="co2">ppm</em></strong></div><div><small>VOC</small><strong><span data-voc>—</span><em data-unit="voc">ppb</em></strong></div></section>
        <section class="device"><button class="device-label" data-open="light">${icon('light')}<span><strong>${esc(this.t("Ночник"))}</strong><small data-light-status>—</small></span></button><button class="power" data-light aria-label="${esc(this.t("Включить или выключить ночник"))}" aria-pressed="false">${icon('power')}</button></section>
        <section class="device"><button class="device-label" data-open="humidifier">${icon('water')}<span><strong>${esc(this.t("Увлажнитель"))}</strong><small data-water>—</small></span></button><button class="mode" data-open="modes"><span data-mode>—</span>${icon('down')}</button><button class="power" data-humidifier aria-label="${esc(this.t("Включить или выключить увлажнитель"))}" aria-pressed="false">${icon('power')}</button></section>
        <footer><button class="heat" data-heat aria-pressed="false">${icon('heat')}<span>${esc(this.t("Обогрев"))}</span></button><span class="window">${icon('window')}<span data-window>—</span></span><ha-icon class="protection" icon="mdi:shield-lock-outline" aria-label="${esc(this.t("Состояние защиты"))}"></ha-icon></footer>
        </div><div class="free-grid" hidden></div><nav class="page-dots" hidden aria-label="${esc(this.t("Экраны панели"))}"></nav><div class="menu-chrome" hidden><button data-page-back aria-label="${esc(this.t("Назад"))}">${icon('back')}</button><strong data-page-title></strong></div><section class="overlay" data-overlay="grid-details" hidden><header><button class="icon" data-close aria-label="${esc(this.t("Назад"))}">${icon('back')}</button><strong data-grid-title></strong></header><div class="overlay-content" data-grid-details></div></section>
        <section class="overlay" data-overlay="modes" hidden><header><button class="icon" data-close aria-label="${esc(this.t("Назад"))}">${icon('back')}</button><strong>${esc(this.t("Режим увлажнителя"))}</strong></header><div class="overlay-content mode-list"></div></section>
        <section class="overlay" data-overlay="humidifier" hidden><header><button class="icon" data-close aria-label="${esc(this.t("Назад"))}">${icon('back')}</button><strong>${esc(this.t("Увлажнитель"))}</strong></header><div class="overlay-content">${icon('water')}<strong data-humidifier-name>${esc(this.t("Увлажнитель"))}</strong><div class="details"><div><small>${esc(this.t("Вода"))}</small><strong data-detail-water>—</strong></div><div><small>${esc(this.t("Цель"))}</small><strong data-detail-target>—</strong></div></div><button class="wide" data-open="modes">${esc(this.t("Режим:"))} <span data-mode>—</span></button></div></section>
        <section class="overlay" data-overlay="light" hidden><header><button class="icon" data-close aria-label="${esc(this.t("Назад"))}">${icon('back')}</button><strong>${esc(this.t("Ночник"))}</strong></header><div class="overlay-content">${icon('light')}<strong data-light-name>${esc(this.t("Свет"))}</strong><button class="wide" data-light>${icon('power')}<span data-light-action>${esc(this.t("Включить"))}</span></button></div></section>
        <section class="overlay service-overlay" data-overlay="settings" hidden><div class="legacy-settings" hidden><header><button class="icon" data-close aria-label="${esc(this.t("Назад"))}">${icon('back')}</button><strong>${esc(this.t("Служебное меню"))}</strong></header><div class="overlay-content settings"><label class="switch"><span>${esc(this.t("Защита от детей"))}</span><input type="checkbox" data-child-lock><span class="track"></span></label><small data-native-status>${esc(this.t("Киоск ещё не подключён"))}</small><p>${esc(this.t("Ночные часы:"))} <span data-schedule></span><br>${esc(this.t("После минуты без касаний"))}</p><button class="wide" data-preview>${icon('clock')}${esc(this.t("Показать часы"))}</button><button class="wide" data-exit hidden>${esc(this.t("Выйти из киоска"))}</button></div></div><div class="free-grid service-grid"></div></section>
        <section class="overlay security-overlay" data-overlay="security" hidden><header><button class="icon" data-close aria-label="${esc(this.t("Назад"))}">${icon('back')}</button><strong data-security-title></strong></header><div data-security-content></div></section>
        <section class="clock" hidden aria-label="${esc(this.t("Ночная заставка"))}"><time data-clock></time><div data-date></div><div class="clock-temperature"><span data-clock-temp>—</span>°<small>${esc(this.t("В комнате"))}</small></div></section>
        <div class="offline" role="status" hidden></div>
        <div class="notice" hidden role="status" aria-live="polite"></div>
      </main>${android?'</dialog>':'</div>'}`;
      this.q('.room').textContent=this.config.room;
      this.q('[data-schedule]').textContent=`${this.config.night_start}–${this.config.night_end}`;
      this.q('[data-schedule]').parentElement.lastChild.textContent=this.t("После {0} с без касаний",{0:this.config.idle_seconds});
      this.q('dialog')?.addEventListener('cancel',e=>e.preventDefault()); this.ensureDialog();
      this.all('[data-step]').forEach(b=>b.addEventListener('click',()=>this.adjust(Number(b.dataset.step))));
      this.all('[data-light]').forEach(b=>b.addEventListener('click',()=>this.toggle('nightlight','light')));
      this.q('[data-humidifier]').addEventListener('click',()=>this.toggle('humidifier','fan'));
      this.q('[data-heat]').addEventListener('click',()=>{const s=this.entity('heating');this.service('climate','set_hvac_mode',{entity_id:this.config.heating,hvac_mode:s?.state==='off'?'heat':'off'});});
      this.all('[data-open]').forEach(b=>b.addEventListener('click',()=>this.open(b.dataset.open)));
      this.all('[data-close]').forEach(b=>b.addEventListener('click',()=>{const back=b.closest('[data-overlay=security]')&&this.alarmReturn;if(back)this.openAlarm(back);else this.close();}));
      this.q('[data-settings]').addEventListener('click',()=>{if(window.HmiKiosk)window.HmiKiosk.requestSettings();else this.open('settings');});
      this.q('[data-child-lock]').addEventListener('change',e=>{if(window.HmiKiosk)window.HmiKiosk.setChildLock(e.target.checked);this.refreshNativeState();});
      this.q('[data-exit]').addEventListener('click',()=>window.HmiKiosk?.exitKiosk());
      this.q('[data-preview]').addEventListener('click',()=>this.previewClock());
      const grid=this.q('.free-grid');grid.hidden=!this.config.widgets;this.q('.screen').classList.toggle('grid-mode',!!this.config.widgets);
      const size=panelSize(this.config);this.style.setProperty('--panel-aspect',`${size.width} / ${size.height}`);this.style.setProperty('--panel-ratio',size.width/size.height);this.style.setProperty('--panel-max',Math.max(640,size.width)+'px');
      themeStyle(this.q('.screen'),this.config);this.q('.screen').style.setProperty('--bg',color(this.config.background,palette(this.config).bg));
      grid.addEventListener('click',e=>{const b=e.target.closest('[data-action]'),w=this.widgets.find(w=>w.id===b?.closest('[data-widget-id]')?.dataset.widgetId);if(w&&b&&!b.disabled)this.widgetAction(w,b.dataset.action,Number(b.dataset.direction));});
      this.q('.service-grid').addEventListener('click',e=>{const b=e.target.closest('[data-action]'),w=this._serviceWidgets?.find(w=>w.id===b?.closest('[data-widget-id]')?.dataset.widgetId);if(w&&b&&!b.disabled)this.widgetAction(w,b.dataset.action,Number(b.dataset.direction),b.dataset.target);});
      this.q('[data-page-back]').onclick=()=>this.navigate('back');
      this.q('.page-dots').addEventListener('click',e=>{const b=e.target.closest('[data-page-id]');if(b)this.navigate(b.dataset.pageId);});
      const details=this.q('[data-grid-details]');
      details.addEventListener('input',e=>{if(e.target.matches('input[type=range][data-device-control]'))this.detailInput(e.target,false);});
      details.addEventListener('change',e=>{if(e.target.matches('input[data-device-control],select[data-device-control]'))this.detailInput(e.target,true);});
      details.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;if(b.dataset.choiceKey)this.chooseDeviceOption(b.dataset.choiceKey,b.dataset.choiceValue);else if(b.dataset.choiceOpen)this.openDeviceChoice(b.dataset.choiceOpen);else if(b.dataset.colorHue!=null)this.applyDeviceControl('color',[Number(b.dataset.colorHue),100]);else if(b.dataset.deviceControl)this.applyDeviceControl(b.dataset.deviceControl);});
      details.addEventListener('pointerdown',e=>{if(e.target.matches('input[type=range]'))this.detailsEditing=e.target.dataset.deviceControl;});
      details.addEventListener('pointercancel',()=>{if(this.detailsEditing)delete this.deviceDrafts[this.detailsEditing];this.detailsEditing=null;this.refreshDeviceDetails();});
      this.renderServiceMenu();this.renderGrid();
      this.refreshNativeState();
    }
    entity(key){return this._hass?.states[this.config[key]];}
    number(key,decimals=0){const s=this.entity(key);const n=Number(s?.state);return isValid(s)&&Number.isFinite(n)?formatNumber(n,decimals,this.config,this._hass):'—';}
    update(){
      if(!this.q('.screen'))return;
      const offline=this.q('.offline');offline.hidden=!this.offline;offline.textContent=this.offline?this.t('Нет связи с Home Assistant'):'';
      this.q('.screen').classList.toggle('is-offline',!!this.offline);
      for(const [id,p] of this.targets){
        const actual=setpoint(this._hass?.states?.[id]);
        if(actual==null||(!p.count&&actual===p.value))this.targets.delete(id);
      }
      const heat=this.entity('heating'), light=this.entity('nightlight'), hum=this.entity('humidifier');
      this.q('[data-current]').textContent=this.number('temperature',1);this.q('[data-clock-temp]').textContent=this.clockReading();
      const target=setpoint(heat),pending=this.targets.get(this.config.heating);
      this.q('[data-target]').textContent=target!=null?formatNumber(pending?.value??target,1,this.config,this._hass)+'°':'—';
      this.q('[data-target]').setAttribute('aria-busy',String(!!pending));
      this.q('[data-temperature-unit]').textContent=this.entity('temperature')?.attributes.unit_of_measurement||this._hass?.config?.unit_system?.temperature||'°C';
      for(const key of ['humidity','co2','voc']){this.q('[data-'+key+']').textContent=this.number(key,0);this.q('[data-unit="'+key+'"]').textContent=this.entity(key)?.attributes.unit_of_measurement||'';}
      this.all('[data-light]').forEach(b=>b.setAttribute('aria-pressed',String(light?.state==='on')));
      this.q('[data-light-status]').textContent=isValid(light)?(light.state==='on'?this.t("Включён"):this.t("Выключен")):this.t("Недоступен");
      this.q('[data-light-action]').textContent=light?.state==='on'?this.t("Выключить"):this.t("Включить");
      this.q('[data-humidifier]').setAttribute('aria-pressed',String(hum?.state==='on'));
      this.q('[data-heat]').setAttribute('aria-pressed',String(isValid(heat)&&heat.state!=='off'));
      this.q('[data-humidifier-name]').textContent=hum?.attributes.friendly_name||this.t("Увлажнитель");this.q('[data-light-name]').textContent=light?.attributes.friendly_name||this.t("Свет");
      this.q('.legacy-main [data-open=light] strong').textContent=entityLabel({entity:this.config.nightlight,type:'light'},this._hass,this.config);this.q('.legacy-main [data-open=humidifier] strong').textContent=entityLabel({entity:this.config.humidifier,type:'humidifier'},this._hass,this.config);
      const water=Number(hum?.attributes.water_level), goal=Number(hum?.attributes.target_humidity);
      this.q('[data-water]').textContent=isValid(hum)&&Number.isFinite(water)?this.t("Вода ")+water+'%':this.t("Нет данных");
      this.q('[data-detail-water]').textContent=Number.isFinite(water)?water+'%':'—';this.q('[data-detail-target]').textContent=Number.isFinite(goal)?goal+'%':'—';
      const mode=isValid(hum)&&selectedDeviceControls({entity:this.config.humidifier},this._hass,true,this.config)[0]?.value;this.all('[data-mode]').forEach(e=>e.textContent=mode?modeLabel(mode,this.config,this._hass):this.t("Режим"));
      const win=this.entity('window');this.q('[data-window]').textContent=isValid(win)?(win.state==='on'?this.t("Окно открыто"):this.t("Окно закрыто")):this.t("Окно: нет данных");
      this.all('[data-step]').forEach(b=>b.disabled=target==null);
      this.q('[data-heat]').disabled=this.busy||!isValid(heat);
      this.all('[data-light]').forEach(b=>b.disabled=this.busy||!isValid(light));this.q('[data-humidifier]').disabled=this.busy||!isValid(hum);
      const modes=hum?.attributes.preset_modes||[];const list=this.q('.mode-list');if(list.dataset.modes!==JSON.stringify(modes)){list.textContent='';modes.forEach(value=>{const b=document.createElement('button');b.textContent=({Auto:this.t("Авто"),Low:this.t("Тихо"),Mid:this.t("Средний"),High:this.t("Максимальный")})[value]||value;b.dataset.preset=value;b.addEventListener('click',()=>{this.service('fan','set_preset_mode',{entity_id:this.config.humidifier,preset_mode:value});this.close();});list.append(b);});list.dataset.modes=JSON.stringify(modes);}list.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.preset===mode)));
      this.renderGrid();this.renderServiceMenu();this.refreshDeviceDetails();if(this.securityWidget)this.q('[data-security-title]').textContent=widgetLabel(this.securityWidget,this._hass,this.config);this.refreshAlarmStatus();this.refreshAlarmView();
    }
    get currentPage(){return this.config.pages?.find(p=>p.id===this.activePage);}
    get widgets(){return this.currentPage?.widgets||this.config.widgets||[];}
    pageList(){return [{id:'main',title:this.config.main_title||this.t("Главный")},...(this.config.pages||[]).filter(p=>p.kind==='page')];}
    renderGrid(){
      if(!this.q('.free-grid')||!this.config.widgets)return;
      patchMarkup(this.q('.free-grid'),this.widgets.map(w=>widgetMarkup(w,this._hass,this.runtimeConfig())).join(''));
      this.q('.free-grid').style.setProperty('--bg',color(this.currentPage?.background,color(this.config.background,palette(this.config).bg)));
      const menu=this.currentPage?.kind==='menu',list=this.pageList(),dots=this.q('.page-dots');dots.hidden=menu||list.length<2;
      patchMarkup(dots,list.map(p=>`<button data-page-id="${esc(p.id)}" class="${p.id===this.activePage?'active':''}" title="${esc(p.title)}" aria-label="${esc(p.title)}" aria-current="${p.id===this.activePage}"></button>`).join(''));
      this.q('.menu-chrome').hidden=!menu;this.q('[data-page-title]').textContent=this.currentPage?.title||'';
    }
    navigate(id){
      if(this.preview)return;
      if(id==='service'){if(window.HmiKiosk)window.HmiKiosk.requestSettings();else this.open('settings');return;}
      if(id==='back')id=this.menuHistory.pop()||'main';
      else if(id!=='main'&&!this.config.pages?.some(p=>p.id===id)){this.notice(this.t("Выберите экран или меню в конструкторе"));return;}
      else if(this.config.pages?.find(p=>p.id===id)?.kind==='menu')this.menuHistory.push(this.activePage||'main');else this.menuHistory=[];
      this.close();this.activePage=id;this.renderGrid();
    }
    beginSwipe(e){
      this.gesture=null;if(this.preview||this.clockShown||this.config.swipe===false||this.currentPage?.kind==='menu'||this.pageList().length<2||e.isPrimary===false)return;
      if(!e.target.closest?.('.free-grid')||[...this.all('[data-overlay]')].some(el=>!el.hidden))return;
      this.gesture={id:e.pointerId,x:e.clientX,y:e.clientY,time:Date.now(),scale:480/this.q('.screen').getBoundingClientRect().width};
    }
    moveSwipe(e){const g=this.gesture;if(!g||g.id!==e.pointerId)return;const dx=(e.clientX-g.x)*g.scale,dy=(e.clientY-g.y)*g.scale;if(Math.abs(dx)>20&&Math.abs(dx)>Math.abs(dy)*1.5){g.moved=true;this.swipeClickPending=true;e.preventDefault();}}
    endSwipe(e){const g=this.gesture;this.gesture=null;if(!g||g.id!==e.pointerId)return;const dx=(e.clientX-g.x)*g.scale,dy=(e.clientY-g.y)*g.scale;if(g.moved)this.swipeClickPending=true;if(Math.abs(dx)<60||Math.abs(dy)>Math.abs(dx)*.5||Date.now()-g.time>1200)return;const pages=this.pageList(),index=pages.findIndex(p=>p.id===(this.activePage||'main')),next=pages[index+(dx<0?1:-1)];if(next){e.preventDefault();this.swipeClickPending=true;this.navigate(next.id);}}
    renderServiceMenu(){
      const grid=this.q('.service-grid');if(!grid)return;
      this._serviceWidgets=serviceWidgets(this.config);
      const options={...this.runtimeConfig(),_native:this.nativeState,_serviceMenu:true};
      patchMarkup(grid,this._serviceWidgets.map(w=>widgetMarkup(w,this._hass,options)).join(''));
      grid.style.setProperty('--bg',color(this.config.service_menu?.background,color(this.config.background,palette(this.config).bg)));
      // Older custom menus may have deleted the schedule. Keep the switch
      // accessible in a separate row without writing over their coordinates.
      const fallback=this.config.allow_night_screen_off===true&&!this._serviceWidgets.some(w=>w.type==='service_schedule'&&w.visible);
      let dock=this.q('.night-dock');
      grid.classList.toggle('with-night-dock',fallback);
      if(!fallback){dock?.remove();return;}
      if(!dock){
        dock=document.createElement('div');dock.className='night-dock free-grid';
        dock.onclick=e=>{if(e.target.closest('[data-action="service_night"]:not(:disabled)'))this.widgetAction({},'service_night');};
        grid.after(dock);
      }
      const w=styleWidget(normalizeWidget({id:'night_dock',type:'service_schedule',x:0,y:0,w:480,h:480,font_size:15}),options);
      patchMarkup(dock,widgetMarkup(w,this._hass,{...options,panel_width:480,panel_height:480}));
    }
    previewClock(){this.close();this.clockPreview=true;this.previewUntil=Date.now()+120000;this.setClock(true);this.tick();}
    service(domain,service,data,{guard,done}={}){
      if(this.preview||!this.online)return Promise.resolve(false);
      const epoch=this.epoch;
      const run=async()=>{
        if(this.epoch!==epoch||!this.online||guard&&!guard())return false;
        this.busy=true;this.update();let ok=false;
        try{
          const payload=typeof data==='function'?data():data;
          if(!actionable(payload.entity_id,this._hass.states?.[payload.entity_id]))return false;
          await this._hass.callService(domain,service,payload);ok=true;
        }catch(e){if(this.epoch===epoch)this.notice(this.t("Не удалось выполнить: ")+(e.message||this.t("нет связи")));}
        finally{if(this.epoch===epoch){this.busy=false;done?.(ok);this.update();}}
        return ok;
      };
      this.serviceQueue=(this.serviceQueue||Promise.resolve()).then(run,run);return this.serviceQueue;
    }
    adjustTarget(id,direction){
      if(!this.online||this.preview||!id?.startsWith('climate.'))return;
      const s=this._hass.states[id],base=setpoint(s);if(base==null)return;
      const a=s.attributes,step=Number(a.target_temp_step)>0&&isNumber(a.target_temp_step)?Number(a.target_temp_step):.1;
      const min=isNumber(a.min_temp)?Number(a.min_temp):5,max=isNumber(a.max_temp)?Number(a.max_temp):35;
      if(min>max||base<min||base>max)return;
      const p=this.targets.get(id)||{value:base,count:0};
      const value=Math.round(clamp(p.value+(direction<0?-step:step),min,max)*100)/100;
      if(p.value===value)return;
      p.value=value;p.count++;p.until=Date.now()+10000;this.targets.set(id,p);this.update();
      this.service('climate','set_temperature',{entity_id:id,temperature:value},{
        guard:()=>this.targets.get(id)===p&&setpoint(this._hass.states[id])!=null,
        done:ok=>{
          if(this.targets.get(id)!==p)return;
          if(!ok)this.targets.delete(id);
          else {p.count--;p.until=Date.now()+10000;}
        }
      });
    }
    widgetAction(w,action,direction,target){
      if(this.preview)return;
      if(action.startsWith('service_')){
        if(this.q('[data-overlay="settings"]').hidden)return;
        if(action==='service_back')this.close();
        else if(action==='service_clock')this.previewClock();
        else if(action==='service_night'&&this.config.allow_night_screen_off===true&&this.nativeState?.nightScreenSupported===true){
          window.HmiKiosk?.setNightScreenOff?.(!this.nativeState.nightScreenOff);
          this.refreshNativeState();
        }
        else if(action==='service_exit')window.HmiKiosk?.exitKiosk();
        else if(action==='service_pin'){if(typeof window.HmiKiosk?.openPinSettings==='function')window.HmiKiosk.openPinSettings();else this.notice(this.t("Обновите приложение киоска для настройки PIN"));}
        else if(action==='service_lock'){window.HmiKiosk?.setChildLock(!this.nativeState?.locked);this.refreshNativeState();}
        else if(action==='service_link')this.navigate(target);return;
      }
      const state=this._hass?.states[w.entity],domain=w.entity?.split('.')[0];
      if(action==='navigate'){this.navigate(w.target||'');return;}
      if(action==='settings'){if(window.HmiKiosk)window.HmiKiosk.requestSettings();else this.open('settings');return;}
      if(!this.online)return;
      if(action==='alarm'){this.openAlarm(w);return;}
      if(action==='keypad'){this.openKeypad(w);return;}
      if(action==='details'||action==='modes'){this.widgetDetails(w,action==='modes');return;}
      if(!actionable(w.entity,state))return;
      if(action==='step'){
        this.adjustTarget(w.entity,direction);
      }else if(action==='toggle'){
        if(domain==='climate'){const modes=state.attributes.hvac_modes||['heat','off'];if(modes.includes('off'))this.service(domain,'set_hvac_mode',{entity_id:w.entity,hvac_mode:state.state==='off'?(modes.includes('heat')?'heat':modes.find(m=>m!=='off')):'off'});}
        else if(['light','fan','humidifier','switch','input_boolean'].includes(domain))this.service(domain,state.state==='on'?'turn_off':'turn_on',{entity_id:w.entity});
        else if(oneShot(w.entity)){
          const id=w.entity,action=['scene','script'].includes(domain)?'turn_on':'press';
          this.service(domain,action,{entity_id:id},{done:ok=>{
            if(!ok)return;
            const marker=Date.now();this.completed.set(id,marker);
            setTimeout(()=>{if(this.completed.get(id)===marker){this.completed.delete(id);this.update();}},800);
          }});
        }
      }
    }
    widgetDetails(w,onlyModes){
      this.open('grid-details');applyWidgetVisualTheme(this.q('[data-overlay="grid-details"]'),w,this.config);this.deviceDetails={widget:w,onlyModes:!!onlyModes};this.deviceDrafts={};this.refreshDeviceDetails();if(onlyModes&&this.deviceChoiceControl('mode')?.control.options.length>4)this.openDeviceChoice('mode');
    }
    refreshDeviceDetails(){
      const info=this.deviceDetails,box=this.q('[data-grid-details]');if(!info||!box||this.q('[data-overlay="grid-details"]').hidden)return;
      const w=info.widget,state=this._hass?.states[w.entity],a=state?.attributes||{},valid=isValid(state),controls=selectedDeviceControls(w,this._hass,info.onlyModes,this.config);
      const extras=info.onlyModes?[]:detailExtras(w).map(item=>({item,control:extraControl(w,item,this._hass,this.config)}));
      for(const [key,draft] of Object.entries(this.deviceDrafts))if(key!==this.detailsEditing&&Date.now()-draft.time>5000)delete this.deviceDrafts[key];
      for(const c of [...controls,...extras.map(x=>x.control)]){
        const draft=this.deviceDrafts[c.key];if(draft&&c.key!==this.detailsEditing&&(Date.now()-draft.time>5000||JSON.stringify(c.value)===JSON.stringify(draft.value)))delete this.deviceDrafts[c.key];
      }
      this.q('[data-grid-title]').textContent=widgetLabel(w,this._hass,this.config);
      const status=valid?(info.onlyModes?this.t("Выберите режим"):this.t("Состояние: {0}{1}{2}",{0:state.state==='on'?this.t("включён"):state.state==='off'?this.t("выключен"):state.state,1:a.water_level!=null?this.t(" · Вода ")+a.water_level+'%':'',2:a.current_humidity!=null?this.t(" · Влажность ")+a.current_humidity+'%':''})):this.t("Устройство недоступно");
      const extraHtml=extras.map(({item,control:c})=>c.kind==='read'?`<section class="detail-control detail-read" data-control-id="${esc(c.key)}"><span>${esc(c.label)}</span><strong>${esc(c.value)}</strong></section>`:detailControlMarkup(c,!extraAvailable(item.entity,this._hass),this.deviceDrafts,this.config,this._hass)).join('');
      const showStatus=!valid||info.onlyModes||!controls.some(c=>c.key==='power')||a.water_level!=null||a.current_humidity!=null;
      patchMarkup(box,`${showStatus?`<p class="device-summary" role="status">${esc(status)}</p>`:''}${controls.map(c=>detailControlMarkup(c,!valid,this.deviceDrafts,this.config,this._hass)).join('')}${extraHtml}${!controls.length&&!extras.length?ownedHtml("<p class=\"device-summary\">Параметры не выбраны или недоступны для этого устройства.</p>",key=>this.t(key)):''}`);
      box.querySelectorAll('input[data-value],select[data-value]').forEach(input=>{if(input.dataset.deviceControl!==this.detailsEditing)input.value=input.dataset.value;});
      this.refreshDeviceChoice();
    }
    detailInput(input,commit){
      if(!this.deviceDetails)return;const key=input.dataset.deviceControl,value=input.type==='range'?Number(input.value):input.value;
      this.deviceDrafts[key]={value,time:Date.now()};this.lastTouch=Date.now();
      if(commit){this.detailsEditing=null;this.applyDeviceControl(key,value);}else{this.detailsEditing=key;this.refreshDeviceDetails();}
    }
    applyDeviceControl(key,value){
      if(!this.online||this.preview||!this.deviceDetails)return;const w=this.deviceDetails.widget,state=this._hass?.states[w.entity],domain=w.entity?.split('.')[0];
      let c=selectedDeviceControls(w,this._hass,this.deviceDetails.onlyModes,this.config).find(c=>c.key===key||c.key==='color'&&['color_hue','color_sat'].includes(key));
      let target=w.entity,targetDomain=domain;
      if(key.startsWith('extra:')){const item=detailExtras(w).find(i=>'extra:'+i.entity===key);if(!item)return;target=item.entity;targetDomain=target.split('.')[0];c=extraControl(w,item,this._hass,this.config);}
      if(!c||!(key.startsWith('extra:')?extraAvailable(target,this._hass):isValid(this._hass?.states[target]))){delete this.deviceDrafts[key];this.detailsEditing=null;this.refreshDeviceDetails();return;}
      const data={entity_id:target};let action;
      if(c.kind==='range'){
        const numeric=Number(value);if(!Number.isFinite(numeric))return;
        const step=c.step,rounded=Math.round((clamp(numeric,c.min,c.max)-c.min)/step)*step+c.min,valueSafe=Math.round(clamp(rounded,c.min,c.max)*1000)/1000;
        this.deviceDrafts[key]={value:valueSafe,time:Date.now()};
        const mapping={brightness:['turn_on','brightness_pct'],color_temp:['turn_on','color_temp_kelvin'],humidity:['set_humidity','humidity'],percentage:['set_percentage','percentage']};
        const [service,field]=key.startsWith('extra:')?['set_value','value']:mapping[key]||[];if(!service)return;action=service;data[field]=valueSafe;
      }else if(c.kind==='select'){
        if(!c.options.includes(value))return;this.deviceDrafts[key]={value,time:Date.now()};
        if(key.startsWith('extra:')){action='select_option';data.option=value;}
        else if(key==='effect'){action='turn_on';data.effect=value;}
        else if(key==='direction'){action='set_direction';data.direction=value;}
        else{action=domain==='fan'?'set_preset_mode':'set_mode';data[domain==='fan'?'preset_mode':'mode']=value;}
      }else if(c.kind==='color'){
        const pair=key==='color'&&Array.isArray(value)?value:[this.deviceDrafts.color_hue?.value??c.value[0],this.deviceDrafts.color_sat?.value??c.value[1]];
        if(!pair.every(n=>Number.isFinite(Number(n))))return;data.hs_color=[clamp(Number(pair[0]),0,360),clamp(Number(pair[1]),0,100)];action='turn_on';this.deviceDrafts.color_hue={value:data.hs_color[0],time:Date.now()};this.deviceDrafts.color_sat={value:data.hs_color[1],time:Date.now()};
      }else if(c.kind==='toggle'){
        const on=this.deviceDrafts[key]?.value??c.value;const next=!on;this.deviceDrafts[key]={value:next,time:Date.now()};
        if(key==='oscillating'){action='oscillate';data.oscillating=next;}else action=next?'turn_on':'turn_off';
      }else if(key==='white'){action='turn_on';data.white=255;}
      else if(c.kind==='button'&&key.startsWith('extra:'))action='press';
      if(!action)return;
      const drafts=this.deviceDrafts;
      const entries=(action==='turn_on'&&data.hs_color?['color_hue','color_sat']:[key]).map(k=>[k,drafts[k]]);
      this.refreshDeviceDetails();
      this.service(targetDomain,action,data,{done:ok=>{
        if(ok||drafts!==this.deviceDrafts)return;
        for(const [k,draft] of entries)if(drafts[k]===draft)delete drafts[k];
      }});
    }
    toggle(key,domain){const e=this.entity(key);if(isValid(e))this.service(domain,e.state==='on'?'turn_off':'turn_on',{entity_id:this.config[key]});}
    adjust(direction){this.adjustTarget(this.config.heating,direction);}
    close(){this.dismissDeviceChoice(false);const settings=this.q('[data-overlay="settings"]');if(!this.preview&&settings&&!settings.hidden){try{window.HmiKiosk?.endAdminSession();}catch(_){}}this.deviceDetails=null;this.deviceDrafts={};this.detailsEditing=null;this.securityToken=(this.securityToken||0)+1;this.alarmView=null;this.alarmReturn=null;this.alarmMessage='';this.alarmRequest=null;this.securityWidget=null;const security=this.q('[data-security-content]');if(security){security.textContent='';delete security._markup;}this.all('[data-overlay]').forEach(e=>e.hidden=true);this.lastTouch=Date.now();}
    open(name){if(['light','humidifier','modes'].includes(name)){const key=name==='light'?'nightlight':'humidifier';if(this.config[key])return this.widgetDetails({id:key,type:name==='light'?'light':'humidifier',entity:this.config[key],label:''},name==='modes');}this.close();const e=this.q('[data-overlay="'+name+'"]');if(e)e.hidden=false;this.refreshNativeState();}
    refreshNativeState(){
      if(!this.q('[data-child-lock]')||this.preview)return;
      let state={owner:false,locked:false};try{if(window.HmiKiosk)state=JSON.parse(window.HmiKiosk.getState());}catch(_){}
      this.nativeState=state;this.renderServiceMenu();
      this.q('[data-child-lock]').checked=!!state.locked;this.q('[data-child-lock]').disabled=!state.owner;
      this.q('[data-native-status]').textContent=state.owner?(state.locked?this.t("Выход и настройки защищены PIN"):this.t("Защита выключена")):(window.HmiKiosk?this.t("Режим киоска ещё не настроен"):this.t("Защита управляется на самой панели"));
      this.q('.protection').style.opacity=state.owner&&state.locked?'1':'.25';this.q('[data-exit]').hidden=!window.HmiKiosk;
    }
    setClock(visible){
      if(this.preview)return;
      if(visible){const idle=this.lastTouch;this.close();this.lastTouch=idle;}
      this.clockShown=visible;
      const clock=this.q('.clock');clock.hidden=!visible;
      this.nightBlank=false;clock.classList.remove('screen-off');
      this.applyBrightness();
      if(!visible||!this.isConnected||this.clockPreview||this.config.allow_night_screen_off!==true||
         this.nativeState?.nightScreenSupported!==true||this.nativeState.nightScreenOff!==true||
         typeof window.HmiKiosk?.sleepUntil!=='function')return;
      const zone=timezoneFor(this.config,this._hass),now=new Date();
      if(!inNight(now,this.config.night_start,this.config.night_end,zone))return;
      const morning=morningDeadline(now,this.config.night_end,zone);
      if(morning-now.getTime()<2500)return;
      this.nightBlank=true;clock.classList.add('screen-off');
      try{window.HmiKiosk.sleepUntil(morning);}catch(_){this.onSleepFailed();}
    }
    tick(){if(this.preview||!this.config||!this.q('.clock'))return;const now=new Date();
      if(this.sourceHass&&!!this.offline===this.online){this.syncConnection();this.update();}
      for(const [id,p] of this.targets)if(Date.now()>p.until){
        this.targets.delete(id);this.update();this.notice(this.t('Температура не подтверждена'));
      }
      this.refreshAlarmStatus();this.refreshDeviceDetails();if(!this.alarmRequest&&!this.q('[data-overlay="security"]').hidden&&Date.now()-this.lastTouch>45000)this.close();if(this.clockPreview&&Date.now()>this.previewUntil)this.clockPreview=false;const night=inNight(now,this.config.night_start,this.config.night_end,timezoneFor(this.config,this._hass));const show=this.clockPreview||(night&&Date.now()-this.lastTouch>=this.config.idle_seconds*1000);if(show!==this.clockShown)this.setClock(show);else this.applyBrightness();this.q('[data-clock]').textContent=new Intl.DateTimeFormat(localeFor(this.config,this._hass),{timeZone:timezoneFor(this.config,this._hass),hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(now);this.q('[data-date]').textContent=new Intl.DateTimeFormat(localeFor(this.config,this._hass),{timeZone:timezoneFor(this.config,this._hass),weekday:'long',day:'numeric',month:'long'}).format(now);if(this.widgets.some(w=>w.type==='clock'))this.renderGrid();}
    notice(text){const e=this.q('.notice');e.textContent=text;e.hidden=false;clearTimeout(this.noticeTimer);this.noticeTimer=setTimeout(()=>e.hidden=true,5000);}
  }
  const CSS=responsiveCss(`
    :host{display:block;color-scheme:dark;font-family:system-ui,sans-serif;font-variant-numeric:tabular-nums}
    .desktop,dialog{container-type:inline-size}
    *{box-sizing:border-box} [hidden]{display:none!important}
    dialog{position:fixed;inset:0;width:100vw;height:100dvh;max-width:none;max-height:none;margin:0;padding:0;border:0;overflow:hidden;background:#101418;color:#f1f3f5}dialog::backdrop{background:#101418}
    .desktop{width:100%;max-width:var(--panel-max,640px);aspect-ratio:var(--panel-aspect,1);margin:auto;overflow:hidden;border-radius:18px}.screen{--bg:#101418;--surface:#1c2228;--text:#f1f3f5;--muted:#a2adb6;--accent:#f4b679;--active:#3d2b1d;container-type:inline-size;position:relative;width:100%;height:100%;padding:3.3cqi;display:grid;grid-template-rows:8.3cqi 1fr 12.9cqi 11.7cqi 11.7cqi 9.2cqi;gap:1.45cqi;overflow:hidden;background:var(--bg);color:var(--text);font-size:3.3cqi;line-height:1.2}
    dialog .screen{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(100vw,calc(100dvh * var(--panel-ratio,1)));height:auto;aspect-ratio:var(--panel-aspect,1)}
    button{font:inherit;color:inherit;border:0;background:var(--surface);display:inline-flex;align-items:center;justify-content:center;gap:1.6cqi;border-radius:2.9cqi;min-height:9.2cqi;cursor:pointer;-webkit-tap-highlight-color:transparent}button:active{filter:brightness(.85)}button:disabled{opacity:.45;cursor:default}button:focus-visible,input:focus-visible{outline:2px solid #f4b679;outline-offset:2px}strong{font-weight:500}small{font-size:2.7cqi;color:var(--muted)}ha-icon{--mdc-icon-size:4.6cqi;flex-shrink:0}header{display:flex;align-items:center;justify-content:space-between}header>div{display:flex;flex-direction:column;gap:.8cqi}header strong{font-size:4.6cqi}.icon{width:9.2cqi;height:9.2cqi;padding:0}.muted{color:var(--muted)}
    .thermostat{min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1cqi}.current-label{font-size:2.7cqi}.temperature{font-size:13.5cqi;letter-spacing:-.035em;font-weight:500;line-height:1.02}.temperature small{font-size:5.2cqi;vertical-align:top;line-height:1.55;margin-left:.7cqi;letter-spacing:0}.adjust{display:flex;align-items:center;gap:6.3cqi}.adjust>button{width:12cqi;height:10.2cqi}.adjust>div{min-width:19cqi;display:flex;flex-direction:column;text-align:center;gap:.4cqi}.adjust strong{font-size:5.6cqi}.adjust small{font-size:2.5cqi}
    .air{display:grid;grid-template-columns:repeat(3,1fr);align-items:center;background:var(--surface);padding:1.4cqi .6cqi;border-radius:3.3cqi}.air>div{display:flex;flex-direction:column;align-items:center;gap:1cqi}.air strong{font-size:5cqi;white-space:nowrap}.air small{font-size:2.5cqi}.air em{font-size:2.3cqi;color:var(--muted);font-style:normal;margin-left:.6cqi}
    .device{display:flex;align-items:center;gap:1.6cqi;background:var(--surface);padding:1.2cqi 1.7cqi;border-radius:3.1cqi;min-width:0}.device-label{flex:1;min-width:0;justify-content:flex-start;background:none;padding:0 .6cqi;gap:2cqi;text-align:left}.device-label>ha-icon{color:var(--muted)}.device-label>span{display:flex;flex-direction:column;gap:.6cqi;min-width:0}.device-label strong{font-size:3.2cqi}.device-label small{font-size:2.3cqi}.power{width:9.2cqi;height:9.2cqi;padding:0;flex-shrink:0;background:var(--bg);color:var(--muted)}.power[aria-pressed=true]{background:var(--active);color:var(--accent)}.mode{font-size:2.8cqi;flex-shrink:0;padding:0 1.7cqi;background:var(--bg);gap:.8cqi}.mode ha-icon{--mdc-icon-size:2.9cqi}
    footer{display:flex;align-items:center;justify-content:space-between;gap:2cqi}.heat{font-size:2.6cqi;min-width:22.5cqi;padding:0 2.5cqi;color:var(--muted)}.heat[aria-pressed=true]{background:var(--active);color:var(--accent)}.heat ha-icon{--mdc-icon-size:3.8cqi}.window{display:flex;align-items:center;gap:1.2cqi;font-size:2.5cqi;color:var(--muted)}.window ha-icon{--mdc-icon-size:3.3cqi}.protection{--mdc-icon-size:3.7cqi;color:var(--muted)}
    .overlay,.clock{position:absolute;inset:0;background:var(--bg);z-index:5;padding:3.3cqi;display:flex;flex-direction:column}.overlay header{justify-content:flex-start;gap:2.5cqi;min-height:9.2cqi}.overlay header strong{font-size:3.5cqi}.overlay-content{flex:1;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3.8cqi}.overlay-content>ha-icon{--mdc-icon-size:9cqi;color:#8ed4db}.mode-list{align-items:stretch;gap:2cqi}.mode-list button{min-height:12.5cqi;justify-content:flex-start;padding:0 4cqi}.mode-list button[aria-pressed=true]{background:var(--active);color:var(--accent)}.details{display:flex;gap:11cqi}.details>div{display:flex;flex-direction:column;text-align:center;gap:1.7cqi}.details strong{font-size:6.3cqi}.wide{padding:0 4cqi;min-height:10.4cqi}.settings{gap:3cqi;text-align:center}.settings p{font-size:2.9cqi;line-height:1.65;color:var(--muted)}.switch{display:flex;align-items:center;justify-content:space-between;width:100%;background:var(--surface);padding:3cqi;border-radius:3cqi;gap:2cqi;position:relative}.switch input{position:absolute;right:4cqi;opacity:0;width:9.2cqi;height:9.2cqi}.track{width:9.6cqi;height:5.6cqi;background:#333e48;border-radius:3cqi;padding:.6cqi}.track:after{content:'';display:block;width:4.4cqi;height:4.4cqi;background:var(--text);border-radius:50%}.switch input:checked+.track{background:var(--accent)}.switch input:checked+.track:after{transform:translateX(4cqi);background:var(--bg)}
    .clock{z-index:20;align-items:center;justify-content:center;background:#000;color:#92979d;padding:6cqi;text-align:center;gap:3cqi;touch-action:none}.clock time{font-size:19cqi;letter-spacing:-.035em;font-weight:400;line-height:1.05}.clock [data-date]{font-size:3.5cqi;color:#666e76}.clock-temperature{font-size:7.5cqi;margin-top:4cqi;color:#7e8993}.clock-temperature small{display:block;font-size:2.5cqi;margin-top:1cqi;color:#5c6670}.notice{position:absolute;z-index:30;bottom:4cqi;left:4cqi;right:4cqi;background:#512820;color:#fff;padding:3cqi;border-radius:2cqi;font-size:3cqi}
    .offline{position:absolute;z-index:4;bottom:0;left:0;right:0;height:8%;display:flex;align-items:center;justify-content:center;background:#663527;color:#fff;font-size:min(3.2cqi,4.2dvh);pointer-events:none}
    .is-offline.grid-mode>.free-grid{inset:0 4% 8%}
    .is-offline .page-dots{bottom:calc(8% + 1cqi)}
    .clock.screen-off>*{visibility:hidden}.clock.screen-off~.notice{display:none}
    .service-grid.with-night-dock{bottom:14%}.service-overlay>.night-dock{inset:87% 3.33% 2%}
    .is-offline .grid-widget button:disabled{opacity:.74}
    .is-offline:not(.grid-mode){padding-bottom:10%}
    .notice{pointer-events:none}
    [data-target][aria-busy=true]{color:var(--accent)}
    .page-dots{position:absolute;bottom:1cqi;left:50%;transform:translateX(-50%);z-index:3;display:flex;gap:1.5cqi;padding:1cqi 1.8cqi;border-radius:3cqi;background:#101418cc}.page-dots button{min-height:0;width:1.7cqi;height:1.7cqi;min-width:0;padding:0;border-radius:50%;background:#64717c}.page-dots button.active{background:#f4b679}.menu-chrome{position:absolute;top:0;left:0;right:0;padding:1.6cqi 3.3cqi;display:flex;align-items:center;gap:2.5cqi;z-index:4;background:#101418ef;font-size:4cqi}.menu-chrome button{min-height:8cqi;width:8cqi}.service-overlay{padding:0!important}.service-links{display:flex;flex-direction:column;gap:2cqi;max-height:24cqi;overflow:auto}.security-overlay{overflow:auto;--primary-text-color:#f1f3f5;--secondary-text-color:#a2adb6;--ha-card-background:#1c2228;--card-background-color:#1c2228;--ha-color-form-background:#101418;--input-fill-color:#101418;--mdc-text-field-ink-color:#f1f3f5;--mdc-theme-surface:#1c2228}.security-overlay header{flex-shrink:0}.security-overlay [data-security-content]{flex:1;min-height:0;padding-top:2cqi}.pin-entry{height:100%;display:flex;flex-direction:column;align-items:center;gap:2cqi;padding:1cqi 4cqi}.pin-entry input{font:inherit;font-size:6cqi;color:#f1f3f5;background:#1c2228;border:1px solid #536170;border-radius:2cqi;padding:2cqi;width:100%;text-align:center;letter-spacing:1cqi}.pin-entry p{font-size:3cqi;min-height:4cqi;margin:0;color:#bac7d2;letter-spacing:0}.pin-entry p[data-valid=true]{color:#8cd5b1}.pin-entry p[data-valid=false]{color:#ffb8ac}.pin-pad{display:grid;grid-template-columns:repeat(3,1fr);gap:2cqi;width:100%;flex:1;min-height:0}.pin-pad button{font-size:5.5cqi;min-height:10cqi}.pin-entry>[data-pin-submit]{width:100%;background:#f4b679;color:#211b14}
    @media(max-height:610px){.current-label{display:none}.temperature{font-size:12cqi}.thermostat{gap:.5cqi}}
    .page-dots,.menu-chrome{background:var(--bg);color:var(--text)}.page-dots button.active{background:var(--accent)}.security-overlay{--primary-text-color:var(--text);--secondary-text-color:var(--muted);--ha-card-background:var(--surface);--card-background-color:var(--surface);--ha-color-form-background:var(--bg);--input-fill-color:var(--bg);--mdc-text-field-ink-color:var(--text);--mdc-theme-surface:var(--surface)}.pin-entry input{background:var(--surface);color:var(--text)}.pin-entry p{color:var(--muted)}.pin-entry>[data-pin-submit]{background:var(--accent);color:var(--bg)}
    ${DEVICE_DETAILS_CSS}
    ${ALARM_UI_CSS}
  `);
  Object.assign(HmiRoomPanel.prototype,ALARM_UI,DEVICE_CHOICE_UI);
    class HmiRoomPanelEditor extends HTMLElement {
    get updateBlocked(){return !!(this.dialog?.open||this.exitDialog?.open||this.provisionDialog?.open||this.recovery);}
    showVersion(){
      const title=this.dialog?.querySelector('.topbar strong')||this.shadowRoot.querySelector('.intro strong');
      if(!title)return;
      const badge=title.parentElement.querySelector('.build-version')||document.createElement('span');
      badge.className='build-version';
      badge.textContent='v'+HmiRoomPanel.version;
      badge.title=this.t('Версия загруженного конструктора');
      if(this.pendingVersion&&this.pendingVersion!==HmiRoomPanel.version){
        badge.classList.add('pending');
        badge.textContent+=' → v'+this.pendingVersion;
        badge.title=this.t('Новая версия загрузится после закрытия редактора. Сохраните изменения.');
      }
      badge.setAttribute('aria-label',badge.textContent+'. '+badge.title);
      title.after(badge);
    }
    set pendingVersion(value){this._pendingVersion=value;this.showVersion();}
    get pendingVersion(){return this._pendingVersion;}
    constructor(){super();this.attachShadow({mode:'open'});this._config={};this.history=[];this.future=[];}
    setConfig(c){if(this.recovery&&JSON.stringify(c)!==JSON.stringify(this._config))this.recovery=null;this._config=clone(c);if(!this.dialog?.open)this.renderHome();}
    set hass(hass){this._hass=hass;if(this.dialog?.open&&!this.drag){if(this._language!==languageFor(this.draft,hass)){this.flushInput();this.rebuildEditor();return;}this.renderCanvas();this.syncEditorLabels();this.shadowRoot.querySelectorAll('ha-form').forEach(f=>f.hass=hass);}}
    t(key,values){return tr(this.dialog?this.draft:this._config,this._hass,key,values);}
    disconnectedCallback(){this.exitDialog?.close();this.dialog?.close();this.provisionDialog?.close();this.provisionDialog?.remove();}
    renderHome(){
      this.shadowRoot.innerHTML=`<style>${EDITOR_CSS}</style><div class="intro"><strong>${esc(this.t("Конструктор настенной панели"))}</strong><p>${esc(this.t("Размещайте элементы мышью, меняйте значки, размеры и устройства. Настройки сохраняются в этой карточке."))}</p><button class="primary" data-launch>${esc(this.t("Открыть конструктор"))}</button><small>${esc(this.t("После применения нажмите «Сохранить» в Home Assistant."))}</small></div>`;
      this.showVersion();
      this.shadowRoot.querySelector('[data-launch]').onclick=()=>this.launch();
      if(this.recovery){
        const button=document.createElement('button');button.textContent=this.t('Восстановить черновик');button.dataset.recover='';
        button.onclick=()=>this.launch(true);this.shadowRoot.querySelector('.intro').append(button);
      }
    }
    launch(recover=false){
      this.draft={room:this.t("Новая комната"),timezone:timezoneFor({},this._hass),night_start:'00:00',night_end:'08:00',idle_seconds:60,...clone(this._config)};
      this.editPage='main';this.draft.pages=normalizePages(this.draft.pages||[],this.draft);
      this.widgets=splitHeaderWidgets(this.draft.widgets||initialWidgets(this.draft),this.draft);this.draft.service_menu={...this.draft.service_menu,widgets:serviceWidgets(this.draft)};this.draft.layout_version=4;
      this.selected=this.widgets.find(w=>w.type==='thermostat')?.id||this.widgets[0]?.id;this.history=[];this.future=[];this.pendingEdit=null;this.pendingInput=null;this.snap=8;this.gridSnap=this.gridSnap??true;this.objectSnap=this.objectSnap??true;this.showGuides=this.showGuides??true;this.alignmentGuides=[];this.serviceInspector=false;
      this.originalDraft=JSON.stringify(this.draft);
      if(recover&&this.recovery){this.restoreHistory(this.recovery.state);this.history=this.recovery.history;this.future=this.recovery.future;this.recovery=null;}
      this.buildEditor();
    }
    buildEditor(){
      this._language=languageFor(this.draft,this._hass);this.lang=this._language;
      this.dialog=document.createElement('dialog');this.dialog.className='builder';
      this.dialog.innerHTML=`<div class="builder-shell"><div class="topbar"><div><strong>${esc(this.t("Конструктор панели"))}</strong><small data-canvas-size>${esc(this.t("Изменения ещё не опубликованы"))}</small></div><div class="top-actions"><button data-cmd="cancel">${esc(this.t("Отмена"))}</button><button class="primary" data-cmd="apply">${esc(this.t("Применить макет"))}</button></div></div><div class="workspace"><aside class="palette"><h3>${esc(this.t("Добавить элемент"))}</h3><div class="add-grid">${Object.entries(TYPES).map(([k,v])=>`<button data-add="${k}">+ ${esc(this.t(v))}</button>`).join('')}</div><h3>${esc(this.t("Элементы на экране"))}</h3><p class="hint">${esc(this.t("Внизу списка — верхний слой."))}</p><div class="layers"></div><button data-cmd="screen" class="screen-settings">${esc(this.t("Настройки экрана"))}</button></aside><section class="stage"><div class="toolbar"><button data-cmd="undo" title="Ctrl+Z">${esc(this.t("↶ Отменить"))}</button><button data-cmd="redo" title="Ctrl+Shift+Z">${esc(this.t("↷ Повторить"))}</button><label>${esc(this.t("Шаг"))} <select data-snap><option value="1">1 px</option><option value="4">4 px</option><option value="8" selected>8 px</option><option value="16">16 px</option></select></label></div><div class="canvas-wrap"><div class="canvas free-grid" tabindex="0" aria-label="${esc(this.t("Макет панели 480 на 480 пикселей"))}"></div></div><div class="stage-hint">${esc(this.t("Перетаскивайте элементы. Тяните за углы или стороны."))}<br>${esc(this.t("Стрелки — перемещение; Shift + стрелки — размер."))}<br>${esc(this.t("Alt — временно без привязок"))}</div><div class="transfer"><button data-cmd="export">${esc(this.t("Скачать макет"))}</button><button data-cmd="import">${esc(this.t("Загрузить макет"))}</button><input type="file" accept="application/json,.json" hidden data-file></div><p class="builder-status" role="status"></p></section><aside class="inspector"></aside></div></div>`;
      this.showVersion();
      this.shadowRoot.append(this.dialog);this.dialog.showModal();
      const androidButton=document.createElement('button');androidButton.className='android-trigger';androidButton.textContent=this.t("Android-панель");androidButton.onclick=()=>openAndroidSetup(this);this.dialog.querySelector('.top-actions').prepend(androidButton);
      const templates=document.createElement('section');templates.className='templates';templates.innerHTML=ownedHtml("<h3>Шаблоны</h3><label class=\"field\">Макет<select data-template><option value=\"climate-comfort\">Климат и комфорт</option><option value=\"blank\">Пустая панель</option></select></label><button data-cmd=\"apply-template\">Применить шаблон</button><p class=\"hint\">Заменит макет и очистит привязки устройств. Можно отменить стрелкой назад.</p>",key=>this.t(key));
      this.dialog.querySelector('.palette h3').before(templates);
      const appearance=document.createElement('section');appearance.className='appearance';appearance.innerHTML=`<h3>${esc(this.t("Оформление"))}</h3><label class="field">${esc(this.t("Стиль"))}<select data-design-choice>${Object.entries(DESIGNS).map(([id,title])=>`<option value="${id}">${esc(this.t(title))}</option>`).join('')}</select></label><label class="field">${esc(this.t("Тема"))}<select data-theme-choice><option value="dark">${esc(this.t("Тёмная"))}</option><option value="light">${esc(this.t("Светлая"))}</option></select></label><button data-cmd="apply-design">${esc(this.t("Применить оформление"))}</button><p class="hint">${esc(this.t("Изменит цвета и скругления всех экранов и меню. Устройства и положение элементов сохранятся."))}</p><button data-cmd="panel-size">${esc(this.t("Размер и ориентация панели"))}</button></section>`;templates.after(appearance);
      const visualSettings=document.createElement('section');visualSettings.className='visual-settings';appearance.append(visualSettings);
      this.dialog.querySelector('.toolbar [data-cmd="undo"]').remove();this.dialog.querySelector('.toolbar [data-cmd="redo"]').remove();
      const historyBar=document.createElement('div');historyBar.className='history-actions';historyBar.innerHTML=ownedHtml("<div><button data-cmd=\"undo\" aria-label=\"Отменить действие\">← Отменить</button><button data-cmd=\"redo\" aria-label=\"Вернуть отменённое действие\">Вернуть →</button></div><small data-history-info aria-live=\"polite\">Нет изменений</small>",key=>this.t(key));this.dialog.querySelector('.top-actions').before(historyBar);
      const tabs=document.createElement('nav');tabs.className='page-tabs';tabs.setAttribute('aria-label',this.t("Экраны и меню"));this.dialog.querySelector('.topbar').after(tabs);
      this.dialog.querySelector('.toolbar').insertAdjacentHTML('beforeend',ownedHtml("<label>Масштаб <select data-zoom><option value=\"fit\">По окну</option><option value=\"1\">100%</option><option value=\"1.25\">125%</option><option value=\"1.5\" selected>150%</option><option value=\"2\">200%</option></select></label>",key=>this.t(key)));
      this.dialog.querySelector('[data-zoom]').onchange=e=>{this.renderCanvas();};
      this.dialog.querySelector('.toolbar').insertAdjacentHTML('beforeend',`<label>${esc(this.t('Язык интерфейса'))}<select data-language aria-label="${esc(this.t('Язык интерфейса'))}"><option value="auto">${esc(this.t('Как в Home Assistant'))}</option><option value="ru">Русский</option><option value="en">English</option></select></label>`);
      this.dialog.querySelector('[data-language]').value=SUPPORTED_LANGUAGES.includes(this.draft.language)?this.draft.language:'auto';
      this.dialog.querySelector('[data-language]').onchange=e=>{this.flushInput();this.remember(null,'Изменить язык интерфейса');this.draft.language=e.target.value;this.rebuildEditor();};
      const snaps=document.createElement('div');snaps.className='snap-options';snaps.innerHTML=`${[['gridSnap','Привязка к сетке'],['objectSnap','Привязка к объектам'],['showGuides','Направляющие']].map(([key,title])=>`<label><input type="checkbox" data-snap-option="${key}" ${this[key]?'checked':''}>${esc(this.t(title))}</label>`).join('')}`;this.dialog.querySelector('.toolbar').after(snaps);
      snaps.querySelectorAll('input').forEach(input=>input.onchange=()=>{this[input.dataset.snapOption]=input.checked;this.renderCanvas();});
      this.dialog.addEventListener('cancel',e=>{e.preventDefault();if(this.drag)this.pointerUp({pointerId:this.drag.pointerId},true);else this.requestExit();});
      this.dialog.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.cmd!=='cancel')this.flushInput();if(b.dataset.page){this.editPage=b.dataset.page;this.selected=null;this.serviceInspector=false;this.renderSelection();}if(b.dataset.add)this.add(b.dataset.add);if(b.dataset.select){this.selected=b.dataset.select;this.serviceInspector=false;this.renderSelection();}if(b.dataset.cmd)this.command(b.dataset.cmd);});
      this.dialog.addEventListener('input',e=>{const input=e.composedPath().find(n=>n?.dataset?.field&&['INPUT','TEXTAREA'].includes(n.tagName));if(input&&input.type!=='checkbox'){this.pendingInput=input;this.renderHistory();}});
      this.dialog.addEventListener('focusin',e=>{const input=e.composedPath().find(n=>n?.dataset?.field&&['INPUT','TEXTAREA'].includes(n.tagName));if(input)input.dataset.historyValue=input.value;});
      this.dialog.addEventListener('change',e=>{const input=e.composedPath().find(n=>n?.dataset?.field&&['INPUT','TEXTAREA'].includes(n.tagName));if(input){input.dataset.historyValue=input.value;if(this.pendingInput===input)this.pendingInput=null;}},true);
      this.dialog.addEventListener('pointerdown',e=>{if(e.target.closest('[data-cmd="undo"],[data-cmd="redo"]'))this.flushInput();},true);
      this.dialog.querySelector('[data-snap]').onchange=e=>{this.snap=Number(e.target.value);this.renderCanvas();};
      this.dialog.querySelector('[data-file]').onchange=e=>this.importFile(e.target.files[0]);
      const canvas=this.dialog.querySelector('.canvas');
      canvas.addEventListener('pointerdown',e=>this.pointerDown(e));canvas.addEventListener('pointermove',e=>this.pointerMove(e));canvas.addEventListener('pointerup',e=>this.pointerUp(e));canvas.addEventListener('pointercancel',e=>this.pointerUp(e,true));
      canvas.addEventListener('lostpointercapture',e=>{if(this.drag?.pointerId===e.pointerId)this.pointerUp(e,true);});
      this.dialog.addEventListener('keydown',e=>this.keyDown(e));
      this.renderSelection();this.loadSelectors();
    }
    rebuildEditor(){const zoom=this.dialog?.querySelector('[data-zoom]')?.value||'1.5',scrolls=['.palette','.inspector','.stage'].map(s=>[s,this.dialog?.querySelector(s)?.scrollTop||0]);this.dialog?.close();this.dialog?.remove();this.dialog=null;this.buildEditor();this.dialog.querySelector('[data-zoom]').value=zoom;this.dialog.querySelector('[data-snap]').value=this.snap;this.renderCanvas();scrolls.forEach(([s,y])=>this.dialog.querySelector(s).scrollTop=y);}
    async loadSelectors(){
      try{if(!customElements.get('ha-form')&&window.loadCardHelpers){const helpers=await window.loadCardHelpers();const tile=helpers.createCardElement({type:'tile',entity:'sun.sun'});await tile.constructor.getConfigElement?.();}if(this.dialog?.open)this.renderInspector();}catch(_){/* The plain entity list remains usable when HA selectors cannot load. */}
    }
    get currentPage(){return this.editPage==='service'?{id:'service',title:this.draft.service_menu.title||this.t("Служебное меню"),kind:'service',widgets:this.draft.service_menu.widgets}:this.draft.pages?.find(p=>p.id===this.editPage);}
    get widgets(){return this.currentPage?.widgets||this.draft.widgets||[];}
    set widgets(value){if(this.editPage==='service')this.draft.service_menu.widgets=value;else if(this.currentPage)this.currentPage.widgets=value;else this.draft.widgets=value;}
    get widget(){return this.widgets.find(w=>w.id===this.selected);}
    captureHistory(){return {draft:clone(this.draft),editPage:this.editPage,selected:this.selected??null};}
    restoreHistory(state){this.draft=clone(state.draft);this.editPage=state.editPage||'main';this.selected=state.selected??null;this.pendingInput=null;this.pendingEdit=null;}
    remember(snapshot,label=this.t("Изменить настройки")){
      this.commitHistory();
      const state=snapshot?.draft?clone(snapshot):{...this.captureHistory(),draft:clone(snapshot||this.draft)};
      this.pendingEdit={state,label};
    }
    commitHistory(){const pending=this.pendingEdit;this.pendingEdit=null;if(!pending||JSON.stringify(pending.state.draft)===JSON.stringify(this.draft))return;pending.after=this.captureHistory();this.history.push(pending);if(this.history.length>100)this.history.shift();this.future=[];}
    hasPendingInput(){const input=this.pendingInput;return !!input?.isConnected&&input.value!==(input.dataset.historyValue??input.defaultValue);}
    flushInput(){const input=this.pendingInput,pending=this.hasPendingInput();this.pendingInput=null;if(pending)input.dispatchEvent(new Event('change',{bubbles:true}));}
    fieldAction(key){return ({x:this.t("Переместить элемент"),y:this.t("Переместить элемент"),w:this.t("Изменить ширину"),h:this.t("Изменить высоту"),font_size:this.t("Изменить размер текста"),label_size:this.t("Изменить размер подписи"),icon_size:this.t("Изменить размер значка"),radius:this.t("Изменить скругление"),label:this.t("Переименовать элемент"),text:this.t("Изменить текст"),icon:this.t("Изменить значок"),background:this.t("Изменить фон"),color:this.t("Изменить цвет текста"),icon_color:this.t("Изменить цвет значка"),visible:this.t("Изменить видимость"),entity:this.t("Выбрать устройство"),temperature_entity:this.t("Выбрать датчик температуры")})[key]||this.t("Изменить настройки");}
    mutate(fn,label){this.remember(null,label);fn();this.renderSelection();}
    renderSelection(){if(this.dialog&&this._language!==languageFor(this.draft,this._hass)){this.rebuildEditor();return;}if(this.editPage!=='main'&&!this.currentPage)this.editPage='main';this.dialog.querySelectorAll('[data-snap-option]').forEach(input=>input.checked=!!this[input.dataset.snapOption]);this.renderPages();this.renderPalette();this.dialog.querySelector('[data-design-choice]').value=this.draft.design||'calm';this.dialog.querySelector('[data-theme-choice]').value=this.draft.theme||'dark';this.renderCanvas();this.renderLayers();this.renderInspector();this.renderHistory();}
    renderPages(){this.dialog.querySelector('.page-tabs').innerHTML=`<div class="page-list"><button data-page="main" class="${this.editPage==='main'?'chosen':''}">${esc(this.draft.main_title||this.t("Главный"))}</button>${(this.draft.pages||[]).map(p=>`<button data-page="${esc(p.id)}" class="${this.editPage===p.id?'chosen':''}">${p.kind==='menu'?'☰ ':''}${esc(p.title)}</button>`).join('')}<button data-page="service" class="${this.editPage==='service'?'chosen':''}">⚙ ${esc(this.draft.service_menu.title||this.t("Служебное меню"))}</button></div><div class="page-actions"><button data-cmd="add-page">${esc(this.t("+ Экран"))}</button><button data-cmd="add-menu">${esc(this.t("+ Меню"))}</button></div>`;}
    renderPalette(){this.renderVisualSettings();this.dialog.querySelector('.add-grid').innerHTML=Object.entries(TYPES).filter(([type])=>!Object.hasOwn(SERVICE_TYPES,type)||this.editPage==='service').map(([type,name])=>`<button data-add="${type}" ${this.widgets.length>=MAX_WIDGETS||REQUIRED_SERVICE_TYPES.includes(type)&&this.widgets.some(w=>w.type===type)?'disabled':''}>+ ${esc(this.t(name))}</button>`).join('');}
    renderHistory(){
      if(!this.dialog)return;this.commitHistory();const pending=this.hasPendingInput(),undo=this.dialog.querySelector('[data-cmd="undo"]'),redo=this.dialog.querySelector('[data-cmd="redo"]');
      undo.disabled=!this.history.length&&!pending;redo.disabled=!this.future.length||pending;
      const label=pending?this.fieldAction(this.pendingInput.dataset.field):this.history.at(-1)?.label;
      undo.title=(label?this.t("Отменить: ")+this.t(label):this.t("Нечего отменять"))+' · Ctrl+Z';redo.title=(this.future.length?this.t("Вернуть: ")+this.t(this.future.at(-1).label):this.t("Нечего возвращать"))+' · Ctrl+Y / Ctrl+Shift+Z';
      const info=this.dialog.querySelector('[data-history-info]');if(info)info.textContent=this.history.length||pending?this.t("Можно отменить: {0}{1}",{0:this.history.length+(pending?1:0),1:this.future.length?this.t(" · Вернуть: ")+this.future.length:''}):this.future.length?this.t("Можно вернуть: ")+this.future.length:this.t("Нет изменений");
    }
    renderCanvas(){
      if(!this.dialog?.open)return;if(!this.drag)this.alignmentGuides=[];const canvas=this.dialog.querySelector('.canvas');
      const size=panelSize(this.draft),zoom=this.dialog.querySelector('[data-zoom]').value,wrap=this.dialog.querySelector('.canvas-wrap');themeStyle(canvas,this.draft);canvas.dataset.guideTheme=this.draft.theme||'dark';wrap.style.aspectRatio=`${size.width} / ${size.height}`;wrap.style.maxWidth='none';wrap.style.width=zoom==='fit'?`min(100%,calc((100dvh - 330px) * ${size.width/size.height}))`:`min(100%,${size.width*Number(zoom)}px)`;canvas.setAttribute('aria-label',this.t("Макет панели {0} на {1} пикселей",{0:size.width,1:size.height}));this.dialog.querySelector('[data-canvas-size]').textContent=this.t("{0} × {1} · изменения ещё не опубликованы",{0:size.width,1:size.height});canvas.style.setProperty('--bg',color(this.editPage==='service'?this.draft.service_menu.background:this.currentPage?.background,color(this.draft.background,palette(this.draft).bg)));canvas.style.setProperty('--step',100*this.snap/size.width+'cqi');
      if(this.thresholdTest?.widget!==this.widget)this.thresholdTest=null;
      this.syncThresholds?.();
      canvas.innerHTML=this.widgets.map(w=>widgetMarkup(w,this._hass,{...this.draft,_editing:true,_serviceMenu:this.editPage==='service',_thresholdTest:this.thresholdTest?.widget===w?this.thresholdTest.value:null,_native:{owner:true,locked:true,nightScreenSupported:true,pinUiVersion:2,pinGraceLabel:this.t("Запрашивать каждый раз"),pinGraceSeconds:0}})).join('');
      if(this.currentPage?.kind==='menu')canvas.insertAdjacentHTML('beforeend',`<div class="editor-menu-bar">← ${esc(this.currentPage.title)}</div>`);
      canvas.querySelectorAll('[data-widget-id]').forEach(el=>{const w=this.widgets.find(w=>w.id===el.dataset.widgetId);if(!w.visible)el.classList.add('editor-hidden');el.classList.toggle('selected',w.id===this.selected);if(w.id===this.selected){el.insertAdjacentHTML('beforeend',`<span class="selection-label">${esc(this.t(TYPES[w.type]))} · ${Math.round(w.w)} × ${Math.round(w.h)}</span>${['nw','n','ne','e','se','s','sw','w'].map(h=>`<span class="resize-handle ${h}" data-handle="${h}"></span>`).join('')}${['n','e','s','w'].map(h=>`<span class="resize-edge ${h}" data-handle="${h}"></span>`).join('')}`);}});
      this.renderAlignmentGuides(canvas);
    }
    renderAlignmentGuides(canvas){
      if(!this.drag||!this.widget)return;
      const size=panelSize(this.draft),w=this.widget,guides=this.alignmentGuides||[],labels=[];
      for(const g of guides){
        const other=g.widget,isX=g.axis==='x',limit=isX?size.height:size.width,position=isX?'y':'x',length=isX?'h':'w';
        const from=other?clamp(Math.min(w[position],other[position])-8,0,limit):0,to=other?clamp(Math.max(w[position]+w[length],other[position]+other[length])+8,0,limit):limit;
        const style=isX?`left:${100*g.value/size.width}%;top:${100*from/size.height}%;height:${100*(to-from)/size.height}%`:`top:${100*g.value/size.height}%;left:${100*from/size.width}%;width:${100*(to-from)/size.width}%`;
        canvas.insertAdjacentHTML('beforeend',`<div class="alignment-guide ${g.axis}" style="${style}" aria-hidden="true"></div>`);
        const label=g.panel?this.t(g.anchor===.5?'Центр панели':'Край панели'):this.t(g.anchor===.5?'Центр: {0}':'Край: {0}',{0:widgetLabel(other,this._hass,this.draft)});
        if(!labels.includes(label))labels.push(label);
        if(other)[...canvas.querySelectorAll('[data-widget-id]')].find(el=>el.dataset.widgetId===other.id)?.classList.add('alignment-target');
      }
      const number=n=>formatNumber(n,Number.isInteger(n)?0:1,this.draft,this._hass);
      canvas.insertAdjacentHTML('beforeend',`<div class="alignment-info" aria-hidden="true"><span>X: ${number(w.x)} · Y: ${number(w.y)} · ${number(w.w)} × ${number(w.h)}</span>${labels.map(text=>`<span class="alignment-badge">${esc(text)}</span>`).join('')}</div>`);
    }
    renderLayers(){this.dialog.querySelector('.layers').innerHTML=this.widgets.map(w=>`<button data-select="${esc(w.id)}" class="${w.id===this.selected?'chosen':''}"><span>${esc(widgetLabel(w,this._hass,this.draft))}</span><small>${esc(this.t(TYPES[w.type]))}${w.visible?'':this.t(" · скрыт")}</small></button>`).join('');}
    syncEditorLabels(){
      this.dialog.querySelectorAll('.layers [data-select]').forEach(button=>{const w=this.widgets.find(w=>w.id===button.dataset.select);if(w){button.querySelector('span').textContent=widgetLabel(w,this._hass,this.draft);button.querySelector('small').textContent=this.t(TYPES[w.type])+(w.visible?'':this.t(" · скрыт"));}});
      this.dialog.querySelectorAll('[data-page]').forEach(button=>{const id=button.dataset.page,page=this.draft.pages.find(p=>p.id===id);button.textContent=id==='main'?(this.draft.main_title||this.t("Главный")):id==='service'?'⚙ '+(this.draft.service_menu.title||this.t("Служебное меню")):(page?.kind==='menu'?'☰ ':'')+(page?.title||'');});
      const w=this.widget;
      if(w&&ENTITY_WIDGET_TYPES.has(w.type)){const input=this.dialog.querySelector('[data-field="label"]');if(input)input.placeholder=w.entity?entityLabel(w,this._hass,this.draft):this.t("Имя из Home Assistant");this.dialog.querySelectorAll('[data-extra-label]').forEach(input=>{const item=w.details_entities?.[Number(input.dataset.extraLabel)];input.placeholder=item?.entity?entityLabel(item,this._hass,this.draft):this.t("Имя из Home Assistant");});}
    }
    field(key,label,value,type='text',attrs=''){return `<label class="field">${esc(label)}<input data-field="${esc(key)}" type="${type}" value="${esc(value??'')}" ${attrs}></label>`;}
    renderVisualSettings(){
      const box=this.dialog.querySelector('.visual-settings');if(!box)return;const p=palette(this.draft);
      const options=(list,value)=>Object.entries(list).map(([key,title])=>`<option value="${key}" ${value===key?'selected':''}>${esc(this.t(title))}</option>`).join('');
      box.innerHTML=`<h4>${esc(this.t('Общий стиль элементов'))}</h4><label class="field">${esc(this.t('Выравнивание содержимого'))}<select data-visual-setting="content_align">${options(CONTENT_ALIGNMENTS,this.draft.content_align||'left')}</select></label><label class="field">${esc(this.t('Активная кнопка'))}<select data-visual-setting="active_style">${options(ACTIVE_STYLES,this.draft.active_style||'soft')}</select></label><label class="field">${esc(this.t('Цвет акцента'))}<input type="color" data-visual-setting="accent_color" value="${p.accent}"></label><label class="field">${esc(this.t('Фон мягкой подсветки'))}<input type="color" data-visual-setting="active_background" value="${p.active}"></label><label class="check"><input type="checkbox" data-visual-setting="press_feedback" ${this.draft.press_feedback===false?'':'checked'}> ${esc(this.t('Реакция на нажатие'))}</label><button data-reset-visual>${esc(this.t('Вернуть цвета темы'))}</button><p class="hint">${esc(this.t('Элементы наследуют общий стиль. Свои настройки доступны справа у выбранного элемента.'))}</p>`;
      box.querySelectorAll('[data-visual-setting]').forEach(input=>input.onchange=()=>{this.remember(null,this.t('Изменить общий стиль элементов'));this.draft[input.dataset.visualSetting]=input.type==='checkbox'?input.checked:input.value;if(input.dataset.visualSetting==='accent_color'&&!this.draft.active_background)box.querySelector('[data-visual-setting=active_background]').value=palette(this.draft).active;this.renderCanvas();this.renderHistory();if(this.widget)this.renderInspector();});
      box.querySelector('[data-reset-visual]').onclick=()=>this.mutate(()=>{delete this.draft.accent_color;delete this.draft.active_background;},this.t('Вернуть цвета темы'));
    }
    renderWidgetVisualSettings(box,w){
      if(w.type==='shape')return;const section=document.createElement('section');section.className='widget-visual-settings';
      const options=(list,value)=>`<option value="inherit" ${!value||value==='inherit'?'selected':''}>${esc(this.t('Как у панели'))}</option>`+Object.entries(list).map(([key,title])=>`<option value="${key}" ${value===key?'selected':''}>${esc(this.t(title))}</option>`).join('');
      const interactive=['light','humidifier','button','alarm','keypad','navigation','settings','service_lock','service_schedule','service_pin','service_clock','service_exit','service_back','service_links'].includes(w.type),p=palette(this.draft);
      section.innerHTML=`<label class="field">${esc(this.t('Выравнивание содержимого'))}<select data-field="content_align">${options(CONTENT_ALIGNMENTS,w.content_align)}</select></label>${interactive?`<label class="field">${esc(this.t('Активная кнопка'))}<select data-field="active_style">${options(ACTIVE_STYLES,w.active_style)}</select></label><div class="fields-2">${this.field('active_color',this.t('Цвет состояния'),color(w.active_color,p.accent),'color')}${this.field('active_background',this.t('Фон подсветки'),color(w.active_background,w.active_color?mixHex(w.active_color,p.surface):p.active),'color')}</div><button data-reset-widget-visual>${esc(this.t('Наследовать подсветку панели'))}</button>`:''}`;
      box.querySelector('[data-field="icon_color"]').closest('.fields-2').after(section);
      section.querySelector('[data-reset-widget-visual]')?.addEventListener('click',()=>this.mutate(()=>{delete w.active_style;delete w.active_color;delete w.active_background;},this.t('Наследовать подсветку панели')));
    }
    renderInspector(){
      const box=this.dialog.querySelector('.inspector'),w=this.widget;
      this.syncThresholds=null;
      if(this.editPage==='service'&&!w){this.renderServiceInspector(box);return;}
      if(!w){this.renderScreen(box);return;}
      box.innerHTML=`<h3>${esc(this.t(TYPES[w.type]))}</h3><div class="widget-actions"><button data-cmd="duplicate" title="${esc(this.t("Копировать элемент"))}">${esc(this.t("Копия"))}</button><button data-cmd="down" title="${esc(this.t("На слой ниже"))}">${esc(this.t("↓ Слой"))}</button><button data-cmd="up" title="${esc(this.t("На слой выше"))}">${esc(this.t("↑ Слой"))}</button><button data-cmd="delete" class="danger">${esc(this.t("Удалить"))}</button></div>${this.field('label',ENTITY_WIDGET_TYPES.has(w.type)?this.t("Своя подпись (необязательно)"):this.t("Название"),w.label,'text',ENTITY_WIDGET_TYPES.has(w.type)?`placeholder="${esc(w.entity?entityLabel(w,this._hass,this.draft):this.t("Имя из Home Assistant"))}"`:'')}${ENTITY_WIDGET_TYPES.has(w.type)?ownedHtml("<button class=\"use-ha-name\" data-auto-label>Использовать имя из HA</button><p class=\"hint\">Пустая подпись — имя из Home Assistant. Переименование в HA автоматически появится на панели.</p>",key=>this.t(key)):''}${w.type==='text'?`<label class="field">${esc(this.t("Текст"))}<textarea data-field="text">${esc(w.text??w.label??'')}</textarea></label>`:''}${w.type==='header'?this.field('subtitle',this.t("Подпись"),w.subtitle??this.t("Климат и комфорт")):''}<div class="ha-selectors"></div><h4>${esc(this.t("Положение и размер, px"))}</h4><div class="fields-2">${['x','y','w','h'].map((k,i)=>this.field(k,[this.t("Отступ слева"),this.t("Отступ сверху"),this.t("Ширина"),this.t("Высота")][i],w[k],'number',`min="${i<2?0:32}" max="${i%2===0?panelSize(this.draft).width:panelSize(this.draft).height}" step="1"`)).join('')}</div><h4>${esc(this.t("Оформление"))}</h4><div class="fields-2">${this.field('font_size',this.t("Размер текста"),w.font_size,'number','min="8" max="512"')}${this.field('label_size',this.t("Размер подписи"),w.label_size,'number','min="8" max="192"')}${this.field('icon_size',this.t("Размер значка"),w.icon_size,'number','min="8" max="384"')}${this.field('radius',this.t("Скругление"),w.radius,'number','min="0" max="320"')}</div><div class="fields-2">${this.field('background',this.t("Фон"),w.background,'color')}${this.field('color',this.t("Цвет текста"),w.color,'color')}${this.field('icon_color',this.t("Цвет значка"),w.icon_color,'color')}</div>${w.type==='sensor'?`<div class="fields-2">${this.field('unit',this.t("Единица"),w.unit??'')}${this.field('decimals',this.t("Знаков после запятой"),w.decimals??0,'number','min="0" max="3"')}</div>`:''}<label class="check"><input type="checkbox" data-field="visible" ${w.visible?'checked':''}> ${esc(this.t("Показывать на панели"))}</label><p class="hint">${esc(this.t("Предпросмотр показывает данные HA. Управление устройствами здесь отключено."))}</p>`;
      this.renderWidgetVisualSettings(box,w);
      if(this.widgets.length>=MAX_WIDGETS||w.type==='service_links')box.querySelector('[data-cmd="duplicate"]').disabled=true;
      box.querySelectorAll('[data-field]').forEach(input=>input.onchange=()=>{this.remember(null,this.fieldAction(input.dataset.field));const key=input.dataset.field;w[key]=input.type==='checkbox'?input.checked:input.type==='number'?Number(input.value):input.value;if(w.type==='service_title'&&key==='label')this.draft.service_menu.title=w[key];Object.assign(w,normalizeWidget(w,0,this.draft));box.querySelectorAll('input[type="number"][data-field]').forEach(field=>{if(w[field.dataset.field]!=null)field.value=w[field.dataset.field];});this.renderCanvas();this.syncEditorLabels();this.renderHistory();});
      if(REQUIRED_SERVICE_TYPES.includes(w.type)){box.querySelector('[data-cmd="delete"]').disabled=true;box.querySelector('[data-cmd="duplicate"]').disabled=true;box.querySelector('[data-field="visible"]').disabled=true;const hint=document.createElement('p');hint.className='hint';hint.textContent=this.t("Системный элемент киоска: положение, размер и оформление редактируются. Он остаётся доступным в служебном меню.");box.querySelector('.widget-actions').after(hint);}
      this.renderSelectors(box.querySelector('.ha-selectors'),w);
      const centre=document.createElement('div');centre.className='centre-controls';centre.innerHTML=`<span>${esc(this.t('Центрировать на панели'))}</span><div><button data-cmd="center-x">${esc(this.t('По горизонтали'))}</button><button data-cmd="center-y">${esc(this.t('По вертикали'))}</button><button data-cmd="center-both">${esc(this.t('По обеим осям'))}</button></div>`;box.querySelector('[data-field="x"]').closest('.fields-2').before(centre);
      const automaticName=box.querySelector('[data-auto-label]');if(automaticName)automaticName.onclick=()=>{if(!String(w.label||'').trim())return;this.remember(null,this.t("Использовать имя из Home Assistant"));w.label='';box.querySelector('[data-field="label"]').value='';this.renderCanvas();this.syncEditorLabels();this.renderHistory();};
      if(['light','humidifier'].includes(w.type))this.renderDeviceInspector(box,w);
      if(w.type==='navigation'){
        const targets=[{id:'main',title:this.draft.main_title||this.t("Главный")},...(this.draft.pages||[]),{id:'back',title:this.t("Вернуться назад")}];
        const holder=document.createElement('label');holder.className='field';holder.innerHTML=`${esc(this.t("Открыть"))}<select data-target><option value="">${esc(this.t("Выберите экран / меню"))}</option>${targets.map(p=>`<option value="${esc(p.id)}" ${w.target===p.id?'selected':''}>${esc(p.title)}</option>`).join('')}</select>`;box.querySelector('.ha-selectors').before(holder);holder.querySelector('select').onchange=e=>{this.remember(null,this.t("Изменить переход"));w.target=e.target.value;this.renderHistory();};
      }
      if(w.type==='settings'){const b=document.createElement('button');b.textContent=this.t("Открыть служебное меню в конструкторе");b.onclick=()=>this.command('service-menu');box.querySelector('.ha-selectors').before(b);}
      if(w.type==='service_pin'){const p=document.createElement('p');p.className='hint';p.textContent=this.t("На устройстве: шестерёнка → «PIN и доступ». Там меняется PIN и выбирается интервал повторного запроса: каждый раз, 30 секунд, 1, 5 или 10 минут. Настройки хранятся отдельно на каждой панели.");box.querySelector('.ha-selectors').after(p);}
      if(w.type==='sensor'){const p=document.createElement('p');p.className='hint';p.textContent=this.t('Показывает значение или статус любой сущности. Нажатие не выполняет команды.');box.querySelector('.ha-selectors').after(p);
        const section=document.createElement('section');section.className='thresholds';p.after(section);
        thresholdInspector(this,section,w);
      }
      if(w.type==='alarm'||w.type==='keypad'){const p=document.createElement('p');p.className='hint';p.textContent=w.type==='alarm'?this.t("Открывает экран управления охраной в стиле панели. Доступные режимы и проверку кода определяет сигнализация HA."):this.t("Выберите сигнализацию или сценарий HA. Для сигнализации код проверяет её интеграция. Сценарий получает поле code и возвращает valid: true / false. Правильный PIN в карточке не хранится.");box.querySelector('.ha-selectors').after(p);}
      if(w.type==='keypad'&&!w.entity?.startsWith('script.')){const action=document.createElement('label');action.className='field';action.innerHTML=`${esc(this.t("Действие сигнализации"))}<select data-alarm-action>${Object.entries(ALARM_ACTIONS).map(([id,a])=>`<option value="${id}" ${(w.alarm_action||'alarm_disarm')===id?'selected':''}>${esc(this.t(a.title))}</option>`).join('')}</select>`;box.querySelector('.ha-selectors').after(action);action.querySelector('select').onchange=e=>{this.remember(null,this.t("Изменить действие сигнализации"));w.alarm_action=e.target.value;this.renderHistory();};}
    }
    renderSelectors(box,w){
      const schema=[],labels={entity:this.t("Устройство / показатель"),temperature_entity:this.t("Датчик температуры"),icon:this.t("Значок")};
      const domains={thermostat:['climate'],light:['light','switch'],humidifier:['fan','humidifier'],sensor:[],window:['binary_sensor'],button:['light','fan','humidifier','switch','input_boolean','climate','scene','script','button','input_button'],alarm:['alarm_control_panel'],keypad:['script','alarm_control_panel']};
      if(w.type==='keypad')labels.entity=this.t("Сигнализация или сценарий");
      if(domains[w.type])schema.push({name:'entity',selector:{entity:domains[w.type].length?{domain:domains[w.type]}:{}}});
      if(w.type==='thermostat')schema.push({name:'temperature_entity',selector:{entity:{domain:['sensor']}}});
      if(!['thermostat','shape','clock'].includes(w.type))schema.push({name:'icon',selector:{icon:{}}});
      if(customElements.get('ha-form')){
        const form=document.createElement('ha-form');form.hass=this._hass;form.data=clone(w);form.schema=schema;form.computeLabel=s=>labels[s.name]||s.name;
        form.addEventListener('value-changed',e=>{e.stopPropagation();const next=e.detail.value;const changed=schema.find(s=>(next[s.name]??'')!==(w[s.name]??''));if(!changed)return;this.remember(null,this.fieldAction(changed.name));schema.forEach(s=>w[s.name]=next[s.name]||'');this.renderCanvas();this.renderLayers();this.syncEditorLabels();this.renderHistory();if(w.type==='sensor'&&changed.name==='entity'){this.thresholdTest=null;this.renderCanvas();}if(['keypad','light','humidifier'].includes(w.type))this.renderInspector();});box.append(form);
      }else{
        box.innerHTML=schema.map(s=>s.name==='icon'?this.field('icon',this.t("Значок MDI"),w.icon,'text','placeholder="mdi:lamp-outline"'):`<label class="field">${labels[s.name]}<select data-fallback="${s.name}"><option value="">${esc(this.t("Не выбрано"))}</option>${Object.entries(this._hass?.states||{}).filter(([id])=>!s.selector.entity.domain?.length||s.selector.entity.domain.includes(id.split('.')[0])).map(([id,state])=>`<option value="${esc(id)}" ${w[s.name]===id?'selected':''}>${esc(state.attributes.friendly_name||id)} · ${esc(id)}</option>`).join('')}</select></label>`).join('');
        box.querySelectorAll('[data-fallback],[data-field]').forEach(input=>input.onchange=()=>{this.remember(null,this.fieldAction(input.dataset.fallback||input.dataset.field));w[input.dataset.fallback||input.dataset.field]=input.value;if(w.type==='sensor'&&input.dataset.fallback==='entity')this.thresholdTest=null;this.renderCanvas();this.syncEditorLabels();this.renderHistory();if(['light','humidifier'].includes(w.type))this.renderInspector();});
      }
    }
    renderDeviceInspector(box,w){
      const section=document.createElement('section');section.className='device-inspector';
      const available=deviceCapabilities(w,this._hass,this.draft),keys=w.type==='light'?['power','brightness','color_temp','color','white','effect']:['power','mode','humidity','percentage','oscillating','direction'];
      section.innerHTML=`<h4>${esc(this.t("Действия при нажатии"))}</h4>${[['icon',this.t("Значок")],['tap',this.t("Название и состояние")]].map(([part,label])=>`<label class="field">${label}<select data-device-action="${part}">${Object.entries(DEVICE_ACTIONS).map(([id,title])=>`<option value="${id}" ${deviceAction(w,part)===id?'selected':''}>${esc(this.t(title))}</option>`).join('')}</select></label>`).join('')}<label class="check"><input type="checkbox" data-device-display="show_power" ${w.show_power!==false?'checked':''}> ${esc(this.t("Отдельная кнопка питания"))}</label>${w.type==='humidifier'?`<label class="check"><input type="checkbox" data-device-display="show_mode" ${w.show_mode!==false?'checked':''}> ${esc(this.t("Кнопка режима на главном экране"))}</label>`:''}<h4>${esc(this.t("Что показывать в параметрах"))}</h4><p class="hint">${esc(this.t("Появятся только возможности, которые предоставляет выбранная сущность HA. Изменение регулятора света может включить светильник."))}</p>${keys.map(key=>{const supported=available.some(c=>c.key===key),checked=Array.isArray(w.details_controls)?w.details_controls.includes(key):supported;return `<label class="check ${supported?'':'unsupported'}"><input type="checkbox" data-detail-choice="${key}" ${checked?'checked':''} ${supported?'':'disabled'}>${esc(this.t(DETAIL_LABELS[key]))}${supported?'':this.t(" · нет у сущности")}</label>`;}).join('')}<h4>${esc(this.t("Дополнительные сущности"))}</h4><p class="hint">${esc(this.t("Добавьте отдельный регулятор влажности, подсветку, переключатель или датчик, если они представлены другими сущностями HA."))}</p><div data-extra-rows></div><button data-extra-add>${esc(this.t("+ Добавить параметр"))}</button>`;
      box.querySelector('.ha-selectors').after(section);
      section.querySelectorAll('[data-device-action]').forEach(input=>input.onchange=()=>{this.remember(null,this.t("Изменить действие при нажатии"));w[input.dataset.deviceAction+'_action']=input.value;this.renderCanvas();this.renderHistory();});
      section.querySelectorAll('[data-device-display]').forEach(input=>input.onchange=()=>{this.remember(null,this.t("Показать или скрыть кнопку"));w[input.dataset.deviceDisplay]=input.checked;this.renderCanvas();this.renderHistory();});
      section.querySelectorAll('[data-detail-choice]').forEach(input=>input.onchange=()=>{this.remember(null,this.t("Выбрать параметры устройства"));w.details_controls=[...section.querySelectorAll('[data-detail-choice]:checked')].map(i=>i.dataset.detailChoice);this.renderCanvas();this.renderHistory();});
      const rows=Array.isArray(w.details_entities)?w.details_entities.filter(item=>item&&typeof item==='object'&&!Array.isArray(item)).slice(0,8):[],holder=section.querySelector('[data-extra-rows]');if(Array.isArray(w.details_entities))w.details_entities=rows;for(const item of rows){if(typeof item.entity!=='string')item.entity='';if(typeof item.label!=='string')item.label='';}
      rows.forEach((item,index)=>{
        const row=document.createElement('div');row.className='extra-entity-row';row.innerHTML=`<label class="field">${esc(this.t("Своя подпись (необязательно)"))}<input data-extra-label="${index}" value="${esc(item.label||'')}" placeholder="${esc(item.entity?entityLabel(item,this._hass,this.draft):this.t("Имя из Home Assistant"))}"></label><div data-extra-selector></div><button data-extra-delete="${index}" class="danger">${esc(this.t("Удалить параметр"))}</button>`;holder.append(row);
        row.querySelector('input').onchange=e=>{this.remember(null,this.t("Переименовать параметр"));item.label=e.target.value.slice(0,80);this.renderHistory();};
        row.querySelector('[data-extra-delete]').onclick=()=>{this.remember(null,this.t("Удалить дополнительный параметр"));w.details_entities.splice(index,1);this.renderInspector();this.renderHistory();};
        const selectEntity=value=>{this.remember(null,this.t("Выбрать дополнительную сущность"));item.entity=value||'';row.querySelector('[data-extra-label]').placeholder=item.entity?entityLabel(item,this._hass,this.draft):this.t("Имя из Home Assistant");this.renderHistory();};
        if(customElements.get('ha-form')){const form=document.createElement('ha-form');form.hass=this._hass;form.schema=[{name:'entity',selector:{entity:{domain:EXTRA_DOMAINS}}}];form.data={entity:item.entity||''};form.computeLabel=()=> this.t("Сущность параметра");form.addEventListener('value-changed',e=>{e.stopPropagation();if(e.detail.value.entity!==item.entity)selectEntity(e.detail.value.entity);});row.querySelector('[data-extra-selector]').append(form);}
        else{const select=document.createElement('select');select.dataset.extraEntity=index;select.innerHTML=ownedHtml("<option value=\"\">Выберите сущность</option>",key=>this.t(key))+Object.entries(this._hass?.states||{}).filter(([id])=>EXTRA_DOMAINS.includes(id.split('.')[0])).map(([id,state])=>`<option value="${esc(id)}" ${item.entity===id?'selected':''}>${esc(state.attributes.friendly_name||id)}</option>`).join('');select.onchange=()=>selectEntity(select.value);const label=document.createElement('label');label.className='field';label.textContent=this.t("Сущность параметра");label.append(select);row.querySelector('[data-extra-selector]').append(label);}
      });
      section.querySelector('[data-extra-add]').disabled=rows.length>=8;
      section.querySelector('[data-extra-add]').onclick=()=>{this.remember(null,this.t("Добавить дополнительный параметр"));w.details_entities=[...rows,{entity:'',label:''}];this.renderInspector();this.renderHistory();};
    }
    renderScreen(box){
      box.innerHTML=`<h3>${esc(this.t("Настройки экрана"))}</h3>${this.field('room',this.t("Название комнаты"),this.draft.room)}${this.field('background',this.t("Фон экрана"),this.currentPage?.background||this.draft.background||palette(this.draft).bg,'color')}<div class="clock-entity"></div><h4>${esc(this.t("Ночная заставка"))}</h4><div class="fields-2">${this.field('night_start',this.t("Начало ночи"),this.draft.night_start,'time')}${this.field('night_end',this.t("Конец ночи"),this.draft.night_end,'time')}</div>${this.field('idle_seconds',this.t("Без касаний, секунд"),this.draft.idle_seconds,'number','min="10" max="3600"')}${this.field('timezone',this.t("Часовой пояс"),this.draft.timezone)}<h4>${esc(this.t("Яркость панели, %"))}</h4><div class="fields-2">${this.field('day_brightness',this.t("Основной экран"),panelBrightness(this.draft,false),'number','min="3.5" max="90" step="0.5"')}${this.field('night_brightness',this.t("Ночные часы"),panelBrightness(this.draft,true),'number','min="3.5" max="90" step="0.5"')}</div><p class="hint">${esc(this.t("Киоск поддерживает яркость от 3,5 до 90 %. Значения применяются при загрузке панели и смене экрана часов."))}</p><label class="check night-option"><input type="checkbox" data-field="allow_night_screen_off" ${this.draft.allow_night_screen_off===true?'checked':''}><span>${esc(this.t("Показать в служебном меню «Гасить экран вместо часов»"))}</span></label><p class="hint">${esc(this.t("На каждой панели режим включается отдельно и сохраняется на следующие ночи. Первое касание только будит экран. Нужен киоск 1.4.0 и совместимая панель."))}</p><button data-cmd="template">${esc(this.t("Восстановить исходный макет"))}</button>`;
      box.querySelectorAll('[data-field]').forEach(input=>input.onchange=()=>{const k=input.dataset.field;let v=input.type==='checkbox'?input.checked:input.type==='number'?Number(input.value):input.value;if(k==='timezone'){input.setCustomValidity('');try{new Intl.DateTimeFormat('ru-RU',{timeZone:v||timezoneFor({},this._hass)});}catch(_){input.setCustomValidity(this.t("Неизвестный часовой пояс"));input.reportValidity();return;}}if(k.endsWith('_brightness')&&input.value!==''){v=Math.round(clamp(v,3.5,90)*2)/2;input.value=String(v);}if(input.type==='number'&&(!input.checkValidity()||!Number.isFinite(v))){input.reportValidity();return;}if(!v&&['night_start','night_end'].includes(k))return;this.remember(null,this.fieldAction(k));const target=k==='background'&&this.currentPage?this.currentPage:this.draft;target[k]=v;this.renderCanvas();this.renderHistory();});
      const holder=box.querySelector('.clock-entity');
      if(customElements.get('ha-form')){const form=document.createElement('ha-form');form.hass=this._hass;form.data={temperature:this.draft.temperature||''};form.schema=[{name:'temperature',selector:{entity:{domain:['sensor']}}}];form.computeLabel=()=> this.t("Температура на ночной заставке");form.addEventListener('value-changed',e=>{e.stopPropagation();this.remember(null,this.t("Выбрать температуру на заставке"));this.draft.temperature=e.detail.value.temperature||'';this.renderHistory();});holder.append(form);}
      else{holder.innerHTML=this.field('temperature',this.t("Датчик для ночных часов"),this.draft.temperature||'');holder.querySelector('input').onchange=e=>{this.remember(null,this.t("Выбрать температуру на заставке"));this.draft.temperature=e.target.value;this.renderHistory();};}
      const pageBox=document.createElement('section');pageBox.className='page-settings';pageBox.innerHTML=`<h3>${this.currentPage?.kind==='menu'?this.t("Это меню"):this.t("Этот экран")}</h3>${this.field('page_title',this.t("Название вкладки"),this.currentPage?.title||this.draft.main_title||this.t("Главный"))}<p class="hint">${this.currentPage?.kind==='menu'?this.t("Меню открывается кнопкой «Открыть экран / меню». Вверху всегда остаётся кнопка возврата."):this.t("Обычные экраны переключаются горизонтальным свайпом. Меню в перелистывании не участвуют.")}</p>${this.currentPage?ownedHtml("<button class=\"danger\" data-cmd=\"delete-page\">Удалить этот экран / меню</button>",key=>this.t(key)):''}<label class="check"><input data-enable-swipe type="checkbox" ${this.draft.swipe===false?'':'checked'}> ${esc(this.t("Переключать экраны свайпом"))}</label><hr>`;
      box.prepend(pageBox);this.renderSizeSettings(box);pageBox.querySelector('[data-field="page_title"]').onchange=e=>{this.remember(null,this.t("Переименовать экран"));if(this.currentPage)this.currentPage.title=e.target.value.slice(0,80);else this.draft.main_title=e.target.value.slice(0,80);this.syncEditorLabels();this.renderCanvas();this.renderHistory();};
      pageBox.querySelector('[data-enable-swipe]').onchange=e=>{this.remember(null,this.t("Настроить перелистывание"));this.draft.swipe=e.target.checked;this.renderHistory();};
    }
    renderSizeSettings(box){
      const size=panelSize(this.draft),section=document.createElement('section');section.className='size-settings';
      section.innerHTML=`<h4>${esc(this.t("Размер всей панели"))}</h4><label class="field">${esc(this.t("Готовый размер"))}<select data-size-preset><option value="custom">${esc(this.t("Свой размер"))}</option>${[[480,480],[800,480],[1024,600],[480,800],[600,1024]].map(([w,h])=>`<option value="${w}x${h}" ${size.width===w&&size.height===h?'selected':''}>${w} × ${h}${w===h?this.t(" · квадрат"):w>h?this.t(" · альбомная"):this.t(" · книжная")}</option>`).join('')}</select></label><div class="fields-2"><label class="field">${esc(this.t("Ширина, px"))}<input data-panel-width type="number" min="240" max="4096" step="1" value="${size.width}"></label><label class="field">${esc(this.t("Высота, px"))}<input data-panel-height type="number" min="240" max="4096" step="1" value="${size.height}"></label></div><button data-swap-size>${esc(this.t("⇄ Поменять ширину и высоту"))}</button><label class="field">${esc(this.t("При изменении размера"))}<select data-resize-mode><option value="scale">${esc(this.t("Масштабировать элементы"))}</option><option value="keep">${esc(this.t("Сохранить размер элементов"))}</option></select></label><button data-apply-size>${esc(this.t("Изменить размер панели"))}</button><p class="hint">${esc(this.t("От 240 до 4096 px по каждой стороне. Размер общий для всех экранов и меню. Элементы за границей будут сдвинуты внутрь. На устройстве макет вписывается целиком, сохраняя пропорции."))}</p>`;
      box.querySelector('h4').before(section);
      const width=section.querySelector('[data-panel-width]'),height=section.querySelector('[data-panel-height]'),preset=section.querySelector('[data-size-preset]');
      preset.onchange=()=>{if(preset.value==='custom')return;[width.value,height.value]=preset.value.split('x');};
      width.oninput=height.oninput=()=>{preset.value='custom';};
      section.querySelector('[data-swap-size]').onclick=()=>{[width.value,height.value]=[height.value,width.value];preset.value=[...preset.options].some(o=>o.value===`${width.value}x${height.value}`)?`${width.value}x${height.value}`:'custom';};
      section.querySelector('[data-apply-size]').onclick=()=>{if(!width.reportValidity()||!height.reportValidity())return;const w=Number(width.value),h=Number(height.value),scale=section.querySelector('[data-resize-mode]').value==='scale';this.mutate(()=>resizePanel(this.draft,w,h,scale),this.t("Изменить размер всей панели"));this.status(this.t("Размер панели: {0} × {1}. Изменение можно отменить стрелкой назад.",{0:w,1:h}));};
    }
    renderServiceInspector(box){
      const menu=this.draft.service_menu||{};
      box.innerHTML=`<h3>${esc(this.t("Служебное меню ⚙"))}</h3><p class="hint">${esc(this.t("Нажмите любой элемент на сетке или в списке слева, чтобы изменить его положение, размер, значок и цвет. Слева можно добавить свои элементы."))}</p>${this.field('service_title',this.t("Заголовок"),menu.title||'','text','placeholder="'+esc(this.t("Служебное меню"))+'"')}${this.field('service_background',this.t("Фон меню"),menu.background||this.draft.background||palette(this.draft).bg,'color')}<label class="check"><input type="checkbox" data-service-clock ${this.widgets.some(w=>w.type==='service_clock'&&w.visible)?'checked':''}> ${esc(this.t("Кнопка «Показать часы»"))}</label><h4>${esc(this.t("Ссылки в служебном меню"))}</h4>${(this.draft.pages||[]).map(p=>`<label class="check"><input type="checkbox" data-service-link="${esc(p.id)}" ${(menu.links||[]).includes(p.id)?'checked':''}> ${esc(p.title)}</label>`).join('')||ownedHtml("<p class=\"hint\">Создайте экран или меню — здесь появятся ссылки на них.</p>",key=>this.t(key))}<p class="hint">${esc(this.t("Защита детей, выход и возврат остаются системными элементами. Их можно передвигать и оформлять. Доступ к этому меню на панели защищён PIN киоска."))}</p><button data-cmd="template">${esc(this.t("Восстановить исходное меню"))}</button>`;
      const save=()=>{
        const before=this.captureHistory();
        const title=box.querySelector('[data-field="service_title"]').value,clock=box.querySelector('[data-service-clock]').checked;
        const links=[...box.querySelectorAll('[data-service-link]:checked')].map(i=>i.dataset.serviceLink);
        const additions=[clock?'service_clock':null,links.length?'service_links':null].filter(type=>type&&!this.widgets.some(w=>w.type===type));
        if(this.widgets.length+additions.length>MAX_WIDGETS){this.renderInspector();this.status(this.t("Максимум 40 элементов"));return;}
        this.draft.service_menu={...this.draft.service_menu,title,background:box.querySelector('[data-field="service_background"]').value,show_clock_preview:clock,links};
        for(const w of this.widgets){
          if(w.type==='service_title')w.label=title;
          if(w.type==='service_clock')w.visible=clock;
          if(w.type==='service_links'&&links.length)w.visible=true;
        }
        for(const type of additions){
          const added=styleWidget(initialServiceWidgets(this.draft).find(w=>w.type===type),this.draft);
          while(this.widgets.some(w=>w.id===added.id))added.id+='_system';
          this.widgets.push(added);
        }
        if(!arrangeLinks(this.draft,this.widgets)){
          this.restoreHistory(before);this.renderSelection();this.status(this.t('Нет места для ссылок. Освободите место в служебном меню.'));return;
        }
        this.remember(before,this.t("Изменить служебное меню"));
        this.renderLayers();this.renderPalette();this.syncEditorLabels();this.renderCanvas();this.renderHistory();
      };
      box.querySelectorAll('input').forEach(i=>i.onchange=save);
    }
    add(type){if(Object.hasOwn(SERVICE_TYPES,type)&&this.editPage!=='service')return;if(REQUIRED_SERVICE_TYPES.includes(type)&&this.widgets.some(w=>w.type===type))return;if(type==='service_links'&&this.widgets.some(w=>w.type===type)){this.selected=this.widgets.find(w=>w.type===type).id;this.renderSelection();return;}if(this.widgets.length>=MAX_WIDGETS){this.status(this.t("Максимум 40 элементов"));return;}this.mutate(()=>{const id='w_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,5);const large=['header','thermostat','light','humidifier'].includes(type);const w=normalizeWidget(styleWidget({id,type,x:16,y:80,w:large?panelSize(this.draft).width-32:160,h:type==='thermostat'?176:type==='header'?48:64,label:ENTITY_WIDGET_TYPES.has(type)?'':this.t(TYPES[type]),...(type==='header'?{show_settings:false}:{})},this.draft),0,this.draft);this.widgets.push(w);this.selected=id;},this.t("Добавить элемент"));}
    command(cmd){
      if(cmd!=='cancel')this.flushInput();
      if(cmd==='apply'||cmd==='export'){
        const invalid=this.dialog.querySelector('.thresholds [aria-invalid=true]');
        if(invalid){invalid.focus();this.status(this.t('Введите числа по возрастанию без повторов.'));return;}
      }
      if(cmd==='cancel'){this.requestExit();return;}
      if(cmd==='apply'){this.finish(true);return;}
      if(cmd==='apply-template'){
        const id=this.dialog.querySelector('[data-template]').value,room=this.draft.room||this.t("Комната");
        this.mutate(()=>{this.draft={...withoutBindings(this.draft),...panelTemplate(id,room,this.draft)};this.editPage='main';this.selected=this.draft.widgets.find(w=>w.type==='thermostat')?.id||this.draft.widgets[0]?.id;this.serviceInspector=false;},this.t("Применить шаблон без устройств"));
        this.status(this.t("Шаблон применён. Выберите устройства справа и датчик ночной заставки в настройках экрана."));return;
      }
      if(cmd==='apply-design'){const design=this.dialog.querySelector('[data-design-choice]').value,theme=this.dialog.querySelector('[data-theme-choice]').value;this.mutate(()=>applyDesign(this.draft,design,theme),this.t("Изменить оформление всех экранов"));return;}
      if(cmd==='panel-size'){this.editPage='main';this.selected=null;this.renderSelection();return;}
      if(cmd==='service-menu'){this.editPage='service';this.serviceInspector=false;this.selected=null;this.renderSelection();return;}
      if(cmd==='add-page'||cmd==='add-menu'){
        if(this.draft.pages.length>=9){this.status(this.t("Максимум 9 дополнительных экранов и меню"));return;}
        this.mutate(()=>{const menu=cmd==='add-menu',id='page_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,5),title=(menu?this.t("Меню "):this.t("Экран "))+(this.draft.pages.length+2);this.draft.pages.push({id,title,kind:menu?'menu':'page',background:this.draft.background,widgets:menu?[]:normalizeWidgets([styleWidget({id:'header',type:'header',x:16,y:16,w:panelSize(this.draft).width-32,h:48,label:title,font_size:22,show_settings:false},this.draft)],this.draft)});this.editPage=id;this.selected=null;this.serviceInspector=false;},cmd==='add-menu'?this.t("Создать меню"):this.t("Создать экран"));return;
      }
      if(cmd==='delete-page'&&this.currentPage&&this.editPage!=='service'){this.mutate(()=>{const id=this.editPage;this.draft.pages=this.draft.pages.filter(p=>p.id!==id);if(this.draft.service_menu?.links)this.draft.service_menu.links=this.draft.service_menu.links.filter(v=>v!==id);this.editPage='main';this.selected=null;},this.t("Удалить экран или меню"));return;}
      if(cmd==='undo'||cmd==='redo'){this.commitHistory();const from=cmd==='undo'?this.history:this.future,to=cmd==='undo'?this.future:this.history;if(!from.length)return;const action=from.pop();to.push(action);this.restoreHistory(cmd==='undo'?action.state:action.after);this.renderSelection();return;}
      if(cmd==='screen'){this.selected=null;this.serviceInspector=false;this.renderSelection();return;}
      if(cmd==='export'){const blob=new Blob([JSON.stringify(this.draft,null,2)],{type:'application/json'});if(blob.size>MAX_LAYOUT_BYTES){this.status(this.t("Файл слишком большой"));return;}const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='hmi-panel-layout.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);this.status(this.t("Макет скачан. В другой карточке нажмите «Загрузить макет»."));return;}
      if(cmd==='import'){this.dialog.querySelector('[data-file]').click();return;}
      if(cmd==='template'){this.mutate(()=>{this.widgets=(this.editPage==='service'?initialServiceWidgets(this.draft):initialWidgets(this.draft)).map(w=>styleWidget(w,this.draft));this.selected=this.widgets[0]?.id;},this.t("Восстановить шаблон"));return;}
      const w=this.widget;if(!w)return;
      if(['center-x','center-y','center-both'].includes(cmd)){this.mutate(()=>{const size=panelSize(this.draft);if(cmd!=='center-y')w.x=(size.width-w.w)/2;if(cmd!=='center-x')w.y=(size.height-w.h)/2;},this.t('Центрировать на панели'));return;}
      if(REQUIRED_SERVICE_TYPES.includes(w.type)&&['delete','duplicate'].includes(cmd))return;
      if(cmd==='duplicate'&&(this.widgets.length>=MAX_WIDGETS||w.type==='service_links')){this.status(this.t(this.widgets.length>=MAX_WIDGETS?'Максимум 40 элементов':'Ссылки меню'));return;}
      this.mutate(()=>{const list=this.widgets,i=list.indexOf(w);if(cmd==='delete'){list.splice(i,1);this.selected=list[Math.min(i,list.length-1)]?.id;}if(cmd==='duplicate'){const copy=normalizeWidget({...clone(w),id:'w_'+Date.now().toString(36),x:w.x+8,y:w.y+8},0,this.draft);list.splice(i+1,0,copy);this.selected=copy.id;}if(cmd==='up'&&i<list.length-1)[list[i],list[i+1]]=[list[i+1],list[i]];if(cmd==='down'&&i>0)[list[i],list[i-1]]=[list[i-1],list[i]];},({delete:this.t("Удалить элемент"),duplicate:this.t("Копировать элемент"),up:this.t("Поднять слой"),down:this.t("Опустить слой")})[cmd]);
    }
    pointerDown(e){
      if(e.button!==0||e.isPrimary===false)return;this.flushInput();const el=e.target.closest('[data-widget-id]'),handle=e.target.closest('[data-handle]')?.dataset.handle||'';this.selected=el?.dataset.widgetId||null;this.renderSelection();if(!el)return;
      const canvas=this.dialog.querySelector('.canvas'),r=canvas.getBoundingClientRect();canvas.focus();e.preventDefault();canvas.setPointerCapture(e.pointerId);
      this.drag={pointerId:e.pointerId,handle,clientX:e.clientX,clientY:e.clientY,scale:panelSize(this.draft).width/r.width,start:clone(this.widget),before:this.captureHistory()};
    }
    pointerMove(e){
      const d=this.drag,w=this.widget;if(!d||!w||d.pointerId!==e.pointerId)return;e.preventDefault();
      if(!d.moved&&Math.hypot(e.clientX-d.clientX,e.clientY-d.clientY)<3)return;d.moved=true;
      const result=snapGeometry(d.start,d.handle,(e.clientX-d.clientX)*d.scale,(e.clientY-d.clientY)*d.scale,this.widgets,panelSize(this.draft),{step:this.snap,grid:this.gridSnap&&!e.altKey,objects:this.objectSnap&&!e.altKey,guides:this.showGuides&&!e.altKey,tolerance:6*d.scale});
      Object.assign(w,result.rect);this.alignmentGuides=result.guides;
      for(const key of ['x','y','w','h']){const input=this.dialog.querySelector(`[data-field="${key}"]`);if(input)input.value=w[key];}
      this.renderCanvas();
    }
    pointerUp(e,cancel=false){if(!this.drag||this.drag.pointerId!==e.pointerId)return;const d=this.drag;this.drag=null;this.alignmentGuides=[];const canvas=this.dialog.querySelector('.canvas');try{if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);}catch(_){}if(cancel)this.restoreHistory(d.before);else if(JSON.stringify(d.before.draft)!==JSON.stringify(this.draft))this.remember(d.before,d.handle?this.t("Изменить размер элемента"):this.t("Переместить элемент"));this.renderSelection();}
    keyDown(e){
      if(e.key==='Escape'&&this.drag){e.preventDefault();e.stopPropagation();this.pointerUp({pointerId:this.drag.pointerId},true);return;}
      const editing=e.composedPath().some(el=>['INPUT','TEXTAREA','SELECT','HA-FORM'].includes(el.tagName));
      if((e.ctrlKey||e.metaKey)&&['z','y'].includes(e.key.toLowerCase())){e.stopPropagation();if(editing)return;e.preventDefault();this.command(e.key.toLowerCase()==='y'||e.shiftKey?'redo':'undo');return;}
      if(editing)return;
      if(!this.widget||!this.dialog.querySelector('.canvas').contains(e.target))return;
      if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();this.command('delete');return;}
      const delta={ArrowLeft:[-this.snap,0],ArrowRight:[this.snap,0],ArrowUp:[0,-this.snap],ArrowDown:[0,this.snap]}[e.key];if(!delta)return;e.preventDefault();
      this.mutate(()=>{const w=this.widget;if(e.shiftKey){w.w=clamp(w.w+delta[0],32,panelSize(this.draft).width-w.x);w.h=clamp(w.h+delta[1],32,panelSize(this.draft).height-w.y);}else{w.x=clamp(w.x+delta[0],0,panelSize(this.draft).width-w.w);w.y=clamp(w.y+delta[1],0,panelSize(this.draft).height-w.h);}},e.shiftKey?this.t("Изменить размер элемента"):this.t("Переместить элемент"));
    }
    async importFile(file){
      if(!file)return;try{if(file.size>MAX_LAYOUT_BYTES)throw new Error(this.t("Файл слишком большой"));const c=JSON.parse(await file.text());if(!c||typeof c!=='object'||!Array.isArray(c.widgets))throw new Error(this.t("В файле нет макета панели"));const widgets=splitHeaderWidgets(c.widgets,c),pages=normalizePages(c.pages||[],c);new Intl.DateTimeFormat('ru-RU',{timeZone:timezoneFor(c,this._hass)});if(c.night_start&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(c.night_start))throw new Error(this.t("Неверное время"));if(c.night_end&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(c.night_end))throw new Error(this.t("Неверное время"));const next={...this.draft,...c,allow_night_screen_off:c.allow_night_screen_off===true,panel_width:panelSize(c).width,panel_height:panelSize(c).height,type:'custom:'+TAG,widgets,pages,layout_version:4};next.service_menu={...c.service_menu,widgets:serviceWidgets({...next,service_menu:c.service_menu})};this.remember(null,this.t("Загрузить макет"));this.draft=next;this.editPage='main';this.selected=widgets[0]?.id;this.renderSelection();this.status(this.t("Макет загружен. Проверьте устройства для этой комнаты."));}catch(e){this.status(this.t("Не удалось загрузить: ")+e.message);}finally{this.dialog.querySelector('[data-file]').value='';}
    }
    status(message){this.dialog.querySelector('.builder-status').textContent=message;}
    requestExit(){
      if(this.exitDialog?.open)return;
      this.flushInput();this.commitHistory();
      if(this.originalDraft===JSON.stringify(this.draft)){this.finish(false);return;}
      const d=this.exitDialog=document.createElement('dialog');d.className='exit-confirm';
      d.innerHTML=`<h3>${esc(this.t('Есть несохранённые изменения'))}</h3>
        <p>${esc(this.t('Черновик можно восстановить, пока открыто редактирование этой карточки в Home Assistant.'))}</p>
        <button data-continue class="primary" autofocus>${esc(this.t('Продолжить редактирование'))}</button>
        <button data-keep>${esc(this.t('Закрыть с черновиком'))}</button>
        <button data-discard class="danger">${esc(this.t('Отбросить изменения'))}</button>`;
      d.onclose=()=>{d.remove();if(this.exitDialog===d)this.exitDialog=null;};
      d.querySelector('[data-continue]').onclick=()=>d.close();
      d.querySelector('[data-keep]').onclick=()=>{this.recovery={state:this.captureHistory(),history:this.history,future:this.future};d.close();this.finish(false);};
      d.querySelector('[data-discard]').onclick=()=>{d.close();this.finish(false);};
      this.shadowRoot.append(d);d.showModal();
    }
    finish(apply){
      if(apply){
        if(!arrangeLinks(this.draft,this.draft.service_menu.widgets)){this.status(this.t('Нет места для ссылок. Освободите место в служебном меню.'));return;}
        this.recovery=null;
        for(const k of ['day_brightness','night_brightness'])if(this.draft[k]!=null)this.draft[k]=panelBrightness(this.draft,k==='night_brightness');
      }
      if(apply){this.draft.widgets=splitHeaderWidgets(this.draft.widgets,this.draft);this.draft.pages=normalizePages(this.draft.pages,this.draft);this.draft.service_menu.widgets=serviceWidgets(this.draft);this._config=clone(this.draft);this.dispatchEvent(new CustomEvent('config-changed',{detail:{config:clone(this._config)},bubbles:true,composed:true}));}
      this.dialog.close();this.dialog.remove();this.dialog=null;this.renderHome();
    }
  }
  const EDITOR_CSS=`
    .builder .night-option{align-items:flex-start;line-height:1.45;margin:12px 0 6px}.night-option input{flex-shrink:0;margin-top:3px}
    .build-version{display:inline-block;vertical-align:middle;white-space:nowrap;margin-inline-start:8px;padding:2px 7px;border-radius:6px;border:1px solid #495d70;background:#233242;color:#d8e6f4;font-size:12px;font-weight:600;line-height:1.35;font-variant-numeric:tabular-nums}
    .build-version.pending{background:#403022;border-color:#976536;color:#ffd3a1}
    :host{display:block;font-family:var(--paper-font-body1_-_font-family,system-ui,sans-serif);color:var(--primary-text-color,#e8edf2);font-size:14px}*{box-sizing:border-box}button,input,select,textarea{font:inherit}button{cursor:pointer;border:1px solid #46505c;border-radius:9px;background:#27313c;color:#e8edf2;padding:9px 12px}button:hover{background:#344352}button:disabled{opacity:.35;cursor:default}.primary{background:#f4b679;color:#211b14;border-color:#f4b679;font-weight:600}.primary:hover{background:#ffd1a3}.intro{padding:16px;display:flex;flex-direction:column;gap:12px;border:1px solid var(--divider-color,#647080);border-radius:12px}.intro p{margin:0;line-height:1.6}.intro small{opacity:.7}.intro strong{font-size:18px}.intro button{align-self:flex-start}.builder{color-scheme:dark;background:#151b23;color:#e8edf2;border:1px solid #394351;border-radius:16px;width:min(1440px,calc(100vw - 24px));height:min(940px,calc(100dvh - 24px));max-width:none;max-height:none;padding:0;overflow:hidden;box-shadow:0 24px 100px #0008}.builder::backdrop{background:#060b13bb}.builder-shell{height:100%;display:flex;flex-direction:column}.topbar{display:flex;align-items:center;justify-content:space-between;padding:16px 20px;border-bottom:1px solid #313c49;gap:16px;flex-shrink:0}.topbar strong{font-size:20px}.topbar small{display:block;color:#93a4b6;margin-top:6px;font-size:12px}.top-actions{display:flex;gap:8px}.workspace{display:grid;grid-template-columns:220px minmax(280px,1fr) 310px;flex:1;min-height:0}.palette,.inspector{padding:16px;overflow:auto;background:#1b232d}.palette{border-right:1px solid #313c49}.inspector{border-left:1px solid #313c49}h3{font-size:15px;margin:0 0 12px}h4{font-size:13px;margin:20px 0 10px;color:#b6c4d3}.hint{font-size:12px;color:#90a2b4;line-height:1.5}.add-grid{display:grid;gap:5px;margin-bottom:24px}.add-grid button{text-align:left;font-size:12px;padding:7px 9px;background:#222d39;border-color:#354352}.layers{display:grid;gap:6px}.layers button{text-align:left;padding:8px;overflow:hidden;background:#202a35}.layers button span,.layers button small{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.layers button small{font-size:10px;color:#92a4b8;margin-top:3px}.layers button.chosen{border-color:#f4b679;background:#3b3026}.screen-settings{width:100%;margin-top:16px}.stage{overflow:auto;display:flex;flex-direction:column;align-items:center;padding:16px;gap:16px;background:radial-gradient(ellipse at 50% 20%,#263546,#141d28)}.toolbar{display:flex;align-items:center;flex-wrap:wrap;gap:8px;width:100%;justify-content:center;font-size:12px}.toolbar button{padding:7px 9px;font-size:12px}.toolbar label{display:flex;align-items:center;gap:6px;color:#a1b3c6}.toolbar select{width:64px;padding:5px;background:#202b38;color:#e8edf2;border:1px solid #46505c;border-radius:6px}.canvas-wrap{width:min(100%,480px);aspect-ratio:1;flex-shrink:0;position:relative;border-radius:18px;box-shadow:0 15px 45px #0007;outline:1px solid #4a5665}.canvas{position:relative!important;width:100%;height:100%;touch-action:none;overflow:visible!important;background-color:var(--bg)!important;border-radius:18px;outline:none}.canvas:after{content:'';position:absolute;inset:0;pointer-events:none;background-image:linear-gradient(#8e9eb00b 1px,transparent 1px),linear-gradient(90deg,#8e9eb00b 1px,transparent 1px);background-size:var(--step) var(--step);z-index:45;border-radius:18px}.canvas .grid-widget{cursor:move;touch-action:none;overflow:visible}.canvas .gw-content{pointer-events:none;overflow:hidden;border-radius:inherit}.canvas .gw-shape{pointer-events:auto}.canvas .selected{outline:2px solid #f4b679;z-index:50}.canvas .gw-hidden{display:block;opacity:.25}.selection-label{position:absolute;bottom:100%;left:0;background:#f4b679;color:#251e17;font:10px system-ui,sans-serif;white-space:nowrap;padding:3px 5px;border-radius:4px 4px 0 0;pointer-events:none;z-index:52}.resize-handle{position:absolute;width:12px;height:12px;background:#f4b679;border:2px solid #152231;border-radius:3px;z-index:53}.resize-handle.nw{left:-6px;top:-6px;cursor:nwse-resize}.resize-handle.ne{right:-6px;top:-6px;cursor:nesw-resize}.resize-handle.sw{left:-6px;bottom:-6px;cursor:nesw-resize}.resize-handle.se{right:-6px;bottom:-6px;cursor:nwse-resize}.stage-hint{font-size:12px;line-height:1.7;color:#a0b2c6;text-align:center}.transfer{display:flex;gap:8px}.transfer button{font-size:12px}.builder-status{color:#f4b679;font-size:12px;line-height:1.5;margin:0;max-width:480px}.widget-actions{display:flex;flex-wrap:wrap;gap:5px;margin-bottom:16px}.widget-actions button{font-size:11px;padding:6px 8px}.danger{color:#ffb7b0}.fields-2{display:grid;grid-template-columns:1fr 1fr;gap:10px}.field{display:flex;flex-direction:column;gap:6px;font-size:12px;color:#b7c7d8;margin-bottom:12px;min-width:0}.field input,.field select,.field textarea{width:100%;min-width:0;background:#111923;border:1px solid #465463;border-radius:7px;color:#f1f5f9;padding:9px;outline:none}.field input:focus,.field textarea:focus,.field select:focus{border-color:#f4b679}.field input[type=color]{padding:3px;height:36px}.field textarea{resize:vertical;min-height:80px}.check{display:flex;align-items:center;gap:10px;font-size:12px;margin:16px 0}.check input{accent-color:#f4b679}.ha-selectors,.clock-entity{margin-top:14px;--primary-text-color:#e8edf2;--secondary-text-color:#93a4b6;--card-background-color:#1b232d;--ha-color-form-background:#111923;--ha-color-form-background-disabled:#202b38;--ha-color-border-neutral-loud:#465463;--input-fill-color:#111923;--input-ink-color:#e8edf2;--input-label-ink-color:#a1b3c6}.ha-selectors ha-form{display:block}
    @media(max-width:1100px){.workspace{grid-template-columns:180px minmax(240px,1fr) 260px}.palette,.inspector{padding:12px}.stage{padding:12px}.builder{width:calc(100vw - 12px);height:calc(100dvh - 12px)}}@media(max-width:760px){.builder{border-radius:6px}.workspace{grid-template-columns:1fr;overflow:auto}.stage{order:0;overflow:visible}.inspector{order:1;overflow:visible;border:0}.palette{order:2;overflow:visible;border:0}.add-grid{grid-template-columns:1fr 1fr}.layers{grid-template-columns:1fr 1fr}.topbar{padding:10px}.topbar strong{font-size:15px}.topbar small{font-size:10px}.top-actions button{font-size:11px;padding:8px}.canvas-wrap{max-width:480px}}
  `+GRID_CSS+VISUAL_UI_CSS+THRESHOLD_CSS+THRESHOLD_EDITOR_CSS+`
    .builder{width:calc(100vw - 12px);height:calc(100dvh - 12px);margin:6px;inset:0;font-size:16px;border-radius:12px;--primary-text-color:#eef3f8;--secondary-text-color:#b4c3d3;--disabled-text-color:#8a9bad;--primary-background-color:#151b23;--secondary-background-color:#1b232d;--card-background-color:#1b232d;--ha-card-background:#1b232d;--primary-color:#f4b679;--text-primary-color:#161b22;--mdc-theme-primary:#f4b679;--mdc-theme-on-primary:#161b22;--mdc-theme-surface:#1b232d;--mdc-theme-on-surface:#eef3f8;--ha-color-form-background:#111923;--ha-color-form-background-disabled:#202b38;--ha-color-border-neutral-loud:#64778b;--ha-color-fill-primary-normal-resting:#f4b679;--ha-color-on-primary-normal:#161b22;--ha-color-text-primary:#eef3f8;--ha-color-text-secondary:#b4c3d3;--input-fill-color:#111923;--input-ink-color:#eef3f8;--input-label-ink-color:#b4c3d3;--input-dropdown-icon-color:#c5d0dc;--mdc-text-field-fill-color:#111923;--mdc-text-field-ink-color:#eef3f8;--mdc-text-field-label-ink-color:#b4c3d3;--mdc-select-fill-color:#111923;--mdc-select-ink-color:#eef3f8;--mdc-select-label-ink-color:#b4c3d3;--mdc-select-dropdown-icon-color:#c5d0dc;--wa-color-surface-default:#1b232d;--wa-color-text-normal:#eef3f8;--wa-color-text-quiet:#b4c3d3}
    .workspace{grid-template-columns:260px minmax(280px,1fr) 360px}.topbar{padding:14px 20px}.topbar strong{font-size:22px}.topbar small{font-size:14px;color:#b4c3d3}.palette,.inspector{padding:20px}.builder h3{font-size:18px}.builder h4{font-size:16px}.add-grid button{font-size:15px;padding:10px 12px}.layers button{font-size:15px;padding:10px}.layers button small{font-size:12px;color:#b4c3d3}.builder .hint,.stage-hint{font-size:14px;color:#b4c3d3}.field,.check{font-size:15px;color:#c5d3e1}.field input,.field select,.field textarea{font-size:16px;min-height:42px}.widget-actions button{font-size:14px;padding:8px 10px}.toolbar,.toolbar button,.toolbar select,.transfer button{font-size:14px}.toolbar label{color:#c5d3e1}.canvas-wrap{width:min(100%,720px);margin:4px auto 0}.stage{padding:20px;gap:18px}.page-tabs{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 20px;background:#19232e;border-bottom:1px solid #465463;flex-shrink:0;overflow:auto}.page-list,.page-actions{display:flex;gap:8px;flex-shrink:0}.page-tabs button{font-size:14px;white-space:nowrap;padding:8px 12px}.page-tabs .chosen{background:#3b3026;border-color:#f4b679;color:#ffe0bf}.page-settings{margin-bottom:20px}.page-settings hr{border:0;border-top:1px solid #465463;margin:20px 0}.editor-menu-bar{position:absolute;inset:0 0 auto;padding:2cqi 3.3cqi;height:11cqi;box-sizing:border-box;font-size:4cqi;background:#101418ef;color:#f1f3f5;z-index:40;pointer-events:none}.builder-status{font-size:14px}.selection-label{font-size:12px}.resize-handle{width:14px;height:14px}.ha-selectors,.clock-entity{--secondary-text-color:#b4c3d3;--input-label-ink-color:#b4c3d3}
    .builder{--ha-color-fill-primary-quiet-resting:#3b3026;--ha-color-fill-primary-quiet-hover:#53402d;--ha-color-fill-neutral-quiet-resting:#202b38;--ha-color-fill-neutral-quiet-hover:#344352;--ha-color-fill-neutral-normal-hover:#344352;--ha-color-on-primary-quiet:#ffe0bf;--ha-color-on-neutral-quiet:#eef3f8;--ha-color-form-background-hover:#202b38;--ha-color-border-neutral-quiet:#465463;--ha-color-neutral-60:#b4c3d3;--wa-form-control-value-color:#eef3f8;--wa-form-control-label-color:#c5d3e1;--wa-form-control-placeholder-color:#b4c3d3;--wa-form-control-background-color:#111923;--wa-form-control-border-color:#64778b;--wa-color-neutral-on-quiet:#c5d3e1;--wa-color-surface-raised:#1b232d}
    .field input::placeholder{color:#a1b3c6;opacity:1}.use-ha-name{font-size:13px;margin-bottom:4px}
    .toolbar [data-language]{width:auto;max-width:240px}.toolbar label:has([data-language]){gap:8px}
    .snap-options{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:10px 16px;flex-shrink:0;width:100%;font-size:13px;color:#c5d3e1}.snap-options label{display:flex;align-items:center;gap:7px;cursor:pointer}.snap-options input{width:16px;height:16px;accent-color:#f4b679;margin:0}.centre-controls{margin:0 0 16px;font-size:13px;color:#c5d3e1}.centre-controls>span{display:block;margin-bottom:8px}.centre-controls>div{display:flex;flex-wrap:wrap;gap:6px}.centre-controls button{font-size:13px;padding:7px 9px}
    .canvas{--guide-color:#65d8ff}.canvas[data-guide-theme=light]{--guide-color:#087e9d}.canvas .selected{outline:2px solid #f4b679}.canvas .alignment-target:not(.selected){outline:1px dashed var(--guide-color);outline-offset:2px}.alignment-guide{position:absolute;z-index:60;pointer-events:none}.alignment-guide.x{border-left:1px dashed var(--guide-color);width:0}.alignment-guide.y{border-top:1px dashed var(--guide-color);height:0}.alignment-info{position:absolute;bottom:8px;left:8px;max-width:calc(100% - 16px);z-index:61;pointer-events:none;display:flex;align-items:center;flex-wrap:wrap;gap:6px;padding:6px 9px;border:1px solid #4f9db8;border-radius:7px;background:#0c2635ef;color:#c9f3ff;font:13px/1.4 system-ui,sans-serif;box-shadow:0 2px 10px #0004}.alignment-badge{padding:2px 6px;background:#164156;border-radius:4px;font-size:12px}
    .exit-confirm{width:min(420px,92vw);border-radius:16px;border:1px solid #53667a;background:#19232e;color:#eef3f8;padding:22px;box-shadow:0 12px 50px #0007}
    .exit-confirm::backdrop{background:#070b11ac}.exit-confirm h3{margin:0}.exit-confirm p{line-height:1.45;color:#c5d3e1}.exit-confirm button{display:block;width:100%;margin-top:10px;padding:12px}
    .canvas .resize-handle{width:14px;height:14px;z-index:54}.resize-handle:before{content:'';position:absolute;inset:-4px}.resize-handle.nw{left:-7px;top:-7px}.resize-handle.ne{right:-7px;top:-7px}.resize-handle.sw{left:-7px;bottom:-7px}.resize-handle.se{right:-7px;bottom:-7px}.resize-handle.n{left:50%;top:-7px;transform:translateX(-50%);cursor:ns-resize}.resize-handle.s{left:50%;bottom:-7px;transform:translateX(-50%);cursor:ns-resize}.resize-handle.w{left:-7px;top:50%;transform:translateY(-50%);cursor:ew-resize}.resize-handle.e{right:-7px;top:50%;transform:translateY(-50%);cursor:ew-resize}.resize-edge{position:absolute;z-index:53}.resize-edge.n,.resize-edge.s{left:12px;right:12px;height:8px;cursor:ns-resize}.resize-edge.n{top:-4px}.resize-edge.s{bottom:-4px}.resize-edge.w,.resize-edge.e{top:12px;bottom:12px;width:8px;cursor:ew-resize}.resize-edge.w{left:-4px}.resize-edge.e{right:-4px}
    .device-inspector{border-top:1px solid #465463;border-bottom:1px solid #465463;margin:18px 0;padding-bottom:18px}.device-inspector .unsupported{color:#8a9bad}.extra-entity-row{padding:12px;border:1px solid #465463;border-radius:10px;margin-bottom:12px}.device-inspector>button{width:100%}
    .appearance,.templates{padding-bottom:20px;margin-bottom:20px;border-bottom:1px solid #465463}.appearance>button,.templates>button{width:100%;margin-bottom:8px}.size-settings{padding:12px;border:1px solid #64778b;border-radius:10px;margin:16px 0}.size-settings>button{width:100%;margin-bottom:12px}
    .history-actions{display:flex;flex-direction:column;align-items:center;gap:5px}.history-actions>div{display:flex;gap:8px}.history-actions button{min-width:124px;font-size:16px;min-height:40px;border-color:#687d91}.history-actions button:not(:disabled){color:#ffe0bf;border-color:#ba8f65;background:#3b3026}.history-actions [data-history-info]{font-size:12px!important;color:#b4c3d3;margin:0;min-height:15px}.history-actions button:focus-visible{outline:2px solid #f4b679;outline-offset:2px}
    @media(min-width:1800px){.workspace{grid-template-columns:280px minmax(280px,1fr) 400px}.fields-2{gap:14px}}@media(max-width:1200px){.workspace{grid-template-columns:200px minmax(240px,1fr) 310px}.palette,.inspector,.stage{padding:12px}.add-grid button{font-size:14px;padding:8px}.page-tabs{padding:8px;gap:8px}}@media(max-width:900px){.workspace{grid-template-columns:1fr;overflow:auto}.stage{overflow:visible;order:0}.inspector{order:1;overflow:visible;border:0}.palette{order:2;overflow:visible;border:0}.page-tabs{display:block}.page-actions{margin-top:8px}.topbar{flex-wrap:wrap}.history-actions{order:3;width:100%}.topbar strong{font-size:17px}.topbar small{font-size:12px}.canvas-wrap{max-width:720px}.top-actions button{font-size:13px}.add-grid,.layers{grid-template-columns:1fr 1fr}}
  `;

  const register=window[Symbol.for('hmi_panel.register.v1')];
  if(register)register(HmiRoomPanel,HmiRoomPanelEditor);
  else {
    // The standalone preview and manually loaded card do not use HA's loader.
    if(!customElements.get(TAG+'-editor'))customElements.define(TAG+'-editor',HmiRoomPanelEditor);
    if(!customElements.get(TAG))customElements.define(TAG,HmiRoomPanel);
  }
  window.customCards=window.customCards||[];if(!window.customCards.some(card=>card.type===TAG))window.customCards.push({type:TAG,name:'Панель комнаты',description:'Панель любого размера с визуальным конструктором',preview:true});
})();
