# DJPro

Диджейский пульт для Windows и Android: две деки, микшер, студия с синтезатором. В версии для Android можно напеть голос с микрофона. Языки: русский, немецкий, английский.

## Состав

- `app` — сама программа (HTML и JavaScript)
- `launcher` — запускалка для Windows, открывает `app/index.html` в отдельном окне Edge или Chrome
- `android` — обёртка для Android 10 и новее

## Запуск в Windows

Соберите запускалку из корня проекта и запустите `DJPro.exe`:

```powershell
& "$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe" /target:winexe /out:DJPro.exe launcher\DJPro.cs
```

Треки и записи хранятся в папке `data`, она появляется после первого запуска и в Git не попадает.

## Сборка APK

Нужны Android SDK (`build-tools 37.0.0`, `android-37.0`) и JDK:

```powershell
android\build.ps1 -Sdk <путь к SDK> -Jdk <путь к JDK>
```

Ключ подписи создаётся при первой сборке. Никому его не передавайте и в Git не добавляйте.

Демо-треки в `android/demo` синтезированы самой программой.

## Авторские права

© 2026 sailor3777-hub. Все права защищены. All rights reserved.
