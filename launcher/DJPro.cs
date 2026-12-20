using System;
using System.Diagnostics;
using System.IO;
using System.Windows.Forms;

// Открывает app\index.html отдельным окном через установленный Microsoft Edge (или Chrome).
static class DJPro
{
    // Сообщение на языке Windows: русский, немецкий, иначе английский
    static void Say(string ru, string de, string en)
    {
        string l = System.Globalization.CultureInfo.CurrentUICulture.TwoLetterISOLanguageName;
        MessageBox.Show(l == "ru" ? ru : l == "de" ? de : en, "DJPro");
    }

    [STAThread]
    static void Main()
    {
        string root = AppDomain.CurrentDomain.BaseDirectory;
        string page = Path.Combine(root, "app", "index.html");
        if (!File.Exists(page))
        {
            Say("Рядом с DJPro.exe нет папки app. Верни её на место.",
                "Der Ordner „app“ neben DJPro.exe fehlt. Bitte leg ihn zurück.",
                "The “app” folder next to DJPro.exe is missing. Please put it back.");
            return;
        }
        string x86 = Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86);
        string x64 = Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles);
        string[] browsers =
        {
            Path.Combine(x86, @"Microsoft\Edge\Application\msedge.exe"),
            Path.Combine(x64, @"Microsoft\Edge\Application\msedge.exe"),
            Path.Combine(x64, @"Google\Chrome\Application\chrome.exe")
        };
        string browser = Array.Find(browsers, File.Exists);
        if (browser == null)
        {
            Say("Не нашёл Microsoft Edge или Google Chrome.",
                "Microsoft Edge oder Google Chrome wurde nicht gefunden.",
                "Microsoft Edge or Google Chrome was not found.");
            return;
        }
        string data = Path.Combine(root, "data");
        string args = "--app=\"" + new Uri(page).AbsoluteUri + "\" --user-data-dir=\"" + data + "\"" +
            " --no-first-run --no-default-browser-check --disable-sync --start-maximized" +
            " --autoplay-policy=no-user-gesture-required --disable-background-timer-throttling";
        Process.Start(new ProcessStartInfo(browser, args) { UseShellExecute = false });
    }
}
