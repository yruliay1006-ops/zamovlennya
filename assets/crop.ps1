# Crop empty background around the product in all images of a page.
# The frame is found once on overview.png (same view for every image), so all pictures are cropped alike.
# Writes "<width> <height>" of the frame to crop.txt in the same folder.
param([string]$dir)
$ErrorActionPreference = 'Stop'
Add-Type -ReferencedAssemblies System.Drawing -TypeDefinition @"
using System;
using System.IO;
using System.Drawing;
using System.Drawing.Imaging;
using System.Runtime.InteropServices;
public static class QrCropper {
  static Rectangle Box(Bitmap b) {
    var d = b.LockBits(new Rectangle(0, 0, b.Width, b.Height), ImageLockMode.ReadOnly, PixelFormat.Format32bppArgb);
    int w = b.Width, h = b.Height, st = d.Stride;
    byte[] px = new byte[st * h];
    Marshal.Copy(d.Scan0, px, 0, px.Length);
    b.UnlockBits(d);
    int x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (int y = 0; y < h; y++) {
      int o = y * st;
      for (int x = 0; x < w; x++, o += 4) {
        int B = px[o], G = px[o + 1], R = px[o + 2];
        int mx = Math.Max(R, Math.Max(G, B)), mn = Math.Min(R, Math.Min(G, B));
        if ((R + G + B) < 636 || mx - mn > 30) {
          if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
        }
      }
    }
    if (x1 < 0) return Rectangle.Empty;
    int m = Math.Max(x1 - x0, y1 - y0) / 25 + 8;
    x0 = Math.Max(0, x0 - m); y0 = Math.Max(0, y0 - m);
    x1 = Math.Min(w - 1, x1 + m); y1 = Math.Min(h - 1, y1 + m);
    return new Rectangle(x0, y0, x1 - x0 + 1, y1 - y0 + 1);
  }
  public static string Run(string dir) {
    string ov = Path.Combine(dir, "overview.png");
    if (!File.Exists(ov)) ov = Path.Combine(dir, "overview.jpg");
    if (!File.Exists(ov)) return "";
    Rectangle r;
    using (var b = new Bitmap(ov)) {
      r = Box(b);
      if (r.IsEmpty || (r.Width > b.Width * 0.97 && r.Height > b.Height * 0.97)) return "";
    }
    foreach (string f in Directory.GetFiles(dir)) {
      string ext = Path.GetExtension(f).ToLower();
      if (ext != ".png" && ext != ".jpg") continue;
      Bitmap c;
      using (var img = Image.FromFile(f)) {
        if (img.Width < r.Right || img.Height < r.Bottom) continue;
        c = new Bitmap(r.Width, r.Height, PixelFormat.Format24bppRgb);
        using (var g = Graphics.FromImage(c)) {
          g.DrawImage(img, new Rectangle(0, 0, r.Width, r.Height), r, GraphicsUnit.Pixel);
        }
      }
      c.Save(f, ext == ".png" ? ImageFormat.Png : ImageFormat.Jpeg);
      c.Dispose();
    }
    return r.Width + " " + r.Height;
  }
}
"@
$res = [QrCropper]::Run($dir)
Set-Content -Path (Join-Path $dir 'crop.txt') -Value $res -Encoding Ascii
