using System.Reflection.Metadata;using System.Reflection.PortableExecutable;using System.Text;
var pe=new PEReader(File.OpenRead(args[0]));var md=pe.GetMetadataReader();
string TN(EntityHandle h){ if(h.Kind==HandleKind.TypeDefinition){var t=md.GetTypeDefinition((TypeDefinitionHandle)h);return md.GetString(t.Namespace)+"."+md.GetString(t.Name);} if(h.Kind==HandleKind.TypeReference){var t=md.GetTypeReference((TypeReferenceHandle)h);return md.GetString(t.Namespace)+"."+md.GetString(t.Name);} return "?";}
string AttrType(CustomAttribute ca){ if(ca.Constructor.Kind==HandleKind.MemberReference){var m=md.GetMemberReference((MemberReferenceHandle)ca.Constructor);return TN(m.Parent);} if(ca.Constructor.Kind==HandleKind.MethodDefinition){var m=md.GetMethodDefinition((MethodDefinitionHandle)ca.Constructor);return TN(m.GetDeclaringType());} return "?";}
string FirstStr(CustomAttribute ca){var b=md.GetBlobReader(ca.Value);if(b.Length<4)return null;b.ReadUInt16();try{return b.ReadSerializedString();}catch{return null;}}
foreach(var th in md.TypeDefinitions){var t=md.GetTypeDefinition(th);var name=md.GetString(t.Namespace)+"."+md.GetString(t.Name);
 bool isEnum=!t.BaseType.IsNil && TN(t.BaseType)=="System.Enum";
 if(isEnum){var sb=new StringBuilder("ENUM "+name+":");foreach(var fh in t.GetFields()){var f=md.GetFieldDefinition(fh);var fn=md.GetString(f.Name);if(fn=="value__")continue;string x=null;foreach(var ch in f.GetCustomAttributes()){var ca=md.GetCustomAttribute(ch);if(AttrType(ca).EndsWith("XmlEnumAttribute"))x=FirstStr(ca);}sb.Append(" "+fn+(x!=null&&x!=fn?"="+x:""));}Console.WriteLine(sb);continue;}
 if(!name.StartsWith("Bluebits.Trikker.Model"))continue;
 var sb2=new StringBuilder("CLASS "+name+" : "+(t.BaseType.IsNil?"":TN(t.BaseType)));
 foreach(var ph in t.GetProperties()){var p=md.GetPropertyDefinition(ph);string kind="";string xn=null;foreach(var ch in p.GetCustomAttributes()){var ca=md.GetCustomAttribute(ch);var at=AttrType(ca);if(at.EndsWith("XmlAttributeAttribute")){kind="@";xn=FirstStr(ca);}else if(at.EndsWith("XmlIgnoreAttribute"))kind="!";else if(at.EndsWith("XmlElementAttribute")||at.EndsWith("XmlArrayItemAttribute")){kind+="<";}}
  var sig=p.DecodeSignature(new Prov(md),null);sb2.Append($"\n   {kind}{md.GetString(p.Name)}{(xn!=null?"("+xn+")":"")}:{sig.ReturnType}");}
 Console.WriteLine(sb2);}
class Prov:ISignatureTypeProvider<string,object>{MetadataReader m;public Prov(MetadataReader m){this.m=m;}
 public string GetArrayType(string e,ArrayShape s)=>e+"[]";public string GetByReferenceType(string e)=>e+"&";public string GetFunctionPointerType(MethodSignature<string> s)=>"fp";public string GetGenericInstantiation(string g,System.Collections.Immutable.ImmutableArray<string> a)=>g+"<"+string.Join(",",a)+">";
 public string GetGenericMethodParameter(object c,int i)=>"M"+i;public string GetGenericTypeParameter(object c,int i)=>"T"+i;public string GetModifiedType(string mo,string u,bool r)=>u;public string GetPinnedType(string e)=>e;public string GetPointerType(string e)=>e+"*";
 public string GetPrimitiveType(PrimitiveTypeCode c)=>c.ToString();public string GetSZArrayType(string e)=>e+"[]";
 public string GetTypeFromDefinition(MetadataReader r,TypeDefinitionHandle h,byte k){var t=r.GetTypeDefinition(h);return r.GetString(t.Name);}
 public string GetTypeFromReference(MetadataReader r,TypeReferenceHandle h,byte k){var t=r.GetTypeReference(h);return r.GetString(t.Name);}
 public string GetTypeFromSpecification(MetadataReader r,object c,TypeSpecificationHandle h,byte k)=>"spec";}
