# Wallpaper API v1
Новый модуль: скопируйте `wallpapers/_template` в `wallpapers/<id>`, правьте `manifest.json` и `module.js`, перезапустите приложение (папки с `_` игнорируются).

**manifest.json**: `id`, `name`, `description`, `category`, `apiVersion` (=1), `scripts[]`, `accent[2]`, `capabilities[]`,
`settings[]` — `{key,label,type: range|color|checkbox|select,default,min,max,step,options,group,capability}`.
Настройка показывается, только если её `capability` есть в `capabilities` модуля. Интерфейс строится из этого описания.

**module.js** вызывает `registerWallpaper(() => ({...}))`. Методы (все, кроме `initialize`, необязательны):
`initialize({canvas})`, `applySettings(s)`, `start()`, `stop()`, `update(dt)`, `render()`, `onPause()`, `onResume()`, `dispose()`,
`hitTest(x,y)` → id зоны с наивысшим приоритетом, `onMouseMove(x,y)`, `onMouseDown/Up/Click(x,y,zone)`.
Координаты: центр экрана = 0, единица = высота экрана, ось Y вверх. Модуль сам выбирает контекст (webgl или 2d).
Любое исключение отключает только этот модуль; ошибки пишутся в `log.txt` в папке данных приложения.
