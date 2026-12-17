[assembly: System.Runtime.CompilerServices.TypeForwardedTo(typeof(System.Drawing.Color))]
[assembly: System.Runtime.CompilerServices.TypeForwardedTo(typeof(System.Drawing.Point))]
[assembly: System.Runtime.CompilerServices.TypeForwardedTo(typeof(System.Drawing.PointF))]
[assembly: System.Runtime.CompilerServices.TypeForwardedTo(typeof(System.Drawing.Size))]
[assembly: System.Runtime.CompilerServices.TypeForwardedTo(typeof(System.Drawing.SizeF))]
[assembly: System.Runtime.CompilerServices.TypeForwardedTo(typeof(System.Drawing.Rectangle))]
[assembly: System.Runtime.CompilerServices.TypeForwardedTo(typeof(System.Drawing.RectangleF))]
[assembly: System.Runtime.CompilerServices.TypeForwardedTo(typeof(System.Drawing.KnownColor))]
[assembly: System.Runtime.CompilerServices.TypeForwardedTo(typeof(System.Drawing.ColorTranslator))]
[assembly: System.Runtime.CompilerServices.TypeForwardedTo(typeof(System.Drawing.SystemColors))]
[assembly: System.Runtime.CompilerServices.TypeForwardedTo(typeof(System.Drawing.ColorConverter))]

namespace System.Drawing{
 public abstract class Image:MarshalByRefObject,IDisposable,ICloneable{public void Dispose(){} public object Clone()=>this; public int Width=>0; public int Height=>0; public Size Size=>default; public static Image FromStream(System.IO.Stream s)=>null; public void Save(System.IO.Stream s,System.Drawing.Imaging.ImageFormat f){} public void Save(string s){}}
 public sealed class Bitmap:Image{public Bitmap(int w,int h){} public Bitmap(System.IO.Stream s){} public Bitmap(Image i){} public Bitmap(string s){} public Color GetPixel(int x,int y)=>default; public void SetPixel(int x,int y,Color c){}}
 public sealed class Font:MarshalByRefObject,IDisposable,ICloneable{public Font(string f,float s){} public Font(string f,float s,FontStyle st){} public Font(FontFamily f,float s,FontStyle st,GraphicsUnit u){} public Font(string f,float s,FontStyle st,GraphicsUnit u){} public void Dispose(){} public object Clone()=>this; public float Size=>0; public string Name=>""; public FontFamily FontFamily=>null; public FontStyle Style=>0; public float GetHeight()=>0;}
 public enum FontStyle{Regular=0,Bold=1,Italic=2,Underline=4,Strikeout=8}
 public enum GraphicsUnit{World,Display,Pixel,Point,Inch,Document,Millimeter}
 public sealed class FontFamily:MarshalByRefObject,IDisposable{public FontFamily(string n){} public void Dispose(){} public string Name=>"";}
 public sealed class Graphics:MarshalByRefObject,IDisposable{public void Dispose(){} public static Graphics FromImage(Image i)=>new Graphics(); public void ScaleTransform(float x,float y){} public void Clear(Color c){} }
 public abstract class Brush:MarshalByRefObject,IDisposable,ICloneable{public void Dispose(){} public object Clone()=>this;}
 public sealed class SolidBrush:Brush{public SolidBrush(Color c){} public Color Color{get;set;}}
 public sealed class Pen:MarshalByRefObject,IDisposable,ICloneable{public Pen(Color c){} public Pen(Color c,float w){} public Pen(Brush b,float w){} public void Dispose(){} public object Clone()=>this; public Color Color{get;set;} public float Width{get;set;}}
 public sealed class Icon:MarshalByRefObject,IDisposable,ICloneable{public void Dispose(){} public object Clone()=>this;}
 public sealed class Region:MarshalByRefObject,IDisposable{public void Dispose(){}}
 public sealed class StringFormat:MarshalByRefObject,IDisposable,ICloneable{public void Dispose(){} public object Clone()=>this;}
}
namespace System.Drawing.Imaging{public sealed class ImageFormat{public ImageFormat(Guid g){} public static ImageFormat Png=>null; public static ImageFormat Jpeg=>null; public static ImageFormat Bmp=>null;} public enum PixelFormat{Format32bppArgb=2498570,Format24bppRgb=137224} public sealed class ImageAttributes:IDisposable,ICloneable{public void Dispose(){} public object Clone()=>this;} public sealed class Metafile:Image{}}
namespace System.Drawing.Drawing2D{public sealed class Matrix:MarshalByRefObject,IDisposable{public void Dispose(){}} public sealed class GraphicsPath:MarshalByRefObject,IDisposable,ICloneable{public void Dispose(){} public object Clone()=>this;} public enum SmoothingMode{Invalid=-1,Default=0,HighSpeed,HighQuality,None,AntiAlias} public enum DashStyle{Solid,Dash,Dot,DashDot,DashDotDot,Custom} public enum LineCap{Flat=0,Square=1,Round=2,Triangle=3}}
namespace System.Drawing.Drawing2D{public enum CompositingMode{A,B,C,D,E,F,G,H}}

namespace System.Drawing.Design{public class UITypeEditor{}}