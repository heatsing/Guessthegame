"""Build reproducible compact geography data and flag atlas from open sources.

Input directory:
 countries.json from https://github.com/mledoze/countries (ODbL-1.0)
 population.json from World Bank SP.POP.TOTL, date=2024 (CC BY 4.0)
 world50.geojson from Natural Earth 1:50m admin 0 countries (public domain)
 flags.zip from https://github.com/hampusborgos/country-flags (public-domain flags)
 countries-LICENSE from mledoze/countries/LICENSE

Run: python scripts/build-country-data.py /path/to/input
Requires Pillow and system Cairo/librsvg (for build only; no runtime dependencies).
"""
import ctypes as C
import io
import json
import math
import shutil
import sys
import tempfile
from collections import Counter
from colorsys import rgb_to_hsv
from pathlib import Path
from zipfile import ZipFile

from PIL import Image

source = Path(sys.argv[1])
out = Path(__file__).resolve().parent.parent / "public" / "country-data"
out.mkdir(parents=True, exist_ok=True)
raw = json.loads((source / "countries.json").read_text())
world = json.loads((source / "world50.geojson").read_text())
population = json.loads((source / "population.json").read_text())[1]
pop = {r["countryiso3code"]: r["value"] for r in population if r["value"] is not None}
pop["VAT"] = 882  # Vatican City State official resident count, 31 December 2024.
names = {r["cca3"]: r["name"]["common"] for r in raw}
pool = sorted((r for r in raw if r["unMember"] or r["cca3"] in {"VAT", "PSE"}), key=lambda r: r["name"]["common"])

rsvg = C.CDLL("librsvg-2.so.2")
cairo = C.CDLL("libcairo.so.2")
gobject = C.CDLL("libgobject-2.0.so.0")
class Dimensions(C.Structure):
    _fields_ = [("width", C.c_int), ("height", C.c_int), ("em", C.c_double), ("ex", C.c_double)]

def sig(lib, name, restype, *args):
    fn = getattr(lib, name)
    fn.restype = restype
    fn.argtypes = list(args)
    return fn

ptr, integer, double = C.c_void_p, C.c_int, C.c_double
handle = sig(rsvg, "rsvg_handle_new_from_data", ptr, C.c_char_p, C.c_size_t, ptr)
dimensions = sig(rsvg, "rsvg_handle_get_dimensions", None, ptr, C.POINTER(Dimensions))
render = sig(rsvg, "rsvg_handle_render_cairo", integer, ptr, ptr)
surface = sig(cairo, "cairo_image_surface_create", ptr, integer, integer, integer)
create = sig(cairo, "cairo_create", ptr, ptr)
scale = sig(cairo, "cairo_scale", None, ptr, double, double)
write = sig(cairo, "cairo_surface_write_to_png", integer, ptr, C.c_char_p)
destroy = sig(cairo, "cairo_destroy", None, ptr)
destroy_surface = sig(cairo, "cairo_surface_destroy", None, ptr)
unref = sig(gobject, "g_object_unref", None, ptr)

def flag_image(data, tmp):
    h = handle(data, len(data), None)
    if not h:
        raise ValueError("Invalid flag SVG")
    d = Dimensions()
    dimensions(h, C.byref(d))
    if d.width <= 0 or d.height <= 0:
        unref(h)
        raise ValueError("Invalid flag dimensions")
    ratio = min(300/d.width, 205/d.height)
    w, height = max(1, round(d.width*ratio)), max(1, round(d.height*ratio))
    s = surface(0, w, height)
    cr = create(s)
    scale(cr, w/d.width, height/d.height)
    ok = render(h, cr)
    status = write(s, str(tmp).encode())
    destroy(cr)
    destroy_surface(s)
    unref(h)
    if not ok or status:
        raise ValueError("Could not render flag")
    return Image.open(tmp).convert("RGBA")

def color_name(rgb):
    r,g,b = [c/255 for c in rgb]
    h,s,v = rgb_to_hsv(r,g,b)
    h *= 360
    if v < .20: return "Black"
    if s < .17:
        return "White" if v >= .72 else ("Black" if v < .34 else "Gray")
    if h < 15 or h >= 345: return "Red"
    if h < 43: return "Brown" if v < .67 else "Orange"
    if h < 72: return "Yellow"
    if h < 169: return "Green"
    if h < 265: return "Blue"
    if h < 332: return "Purple"
    return "Red"

def palette(img):
    counts = Counter(color_name((r,g,b)) for r,g,b,a in img.getdata() if a >= 220)
    total = sum(counts.values())
    if not total: raise ValueError("Empty flag")
    return sorted(c for c,n in counts.items() if n/total >= .035)

aliases = {
 "USA":["US","U.S.","America","United States of America"], "GBR":["UK","Great Britain","Britain"],
 "CZE":["Czech Republic"],"TUR":["Turkey","Türkiye"],"CIV":["Ivory Coast","Cote d'Ivoire"],
 "MMR":["Burma"],"SWZ":["Swaziland"],"CPV":["Cape Verde"],"TLS":["East Timor"],
 "COD":["Congo Kinshasa","Democratic Republic of the Congo","DRC"],"COG":["Congo Brazzaville","Republic of Congo"],
 "PRK":["DPRK","Korea North"],"KOR":["Republic of Korea","Korea South"],"VNM":["Viet Nam"],
 "PSE":["Palestine","State of Palestine","West Bank and Gaza"],"VAT":["Holy See","Vatican"],
 "RUS":["Russian Federation"],"LAO":["Lao PDR"],"BOL":["Plurinational State of Bolivia"],
 "TZA":["United Republic of Tanzania"],"MDA":["Republic of Moldova"],"IRN":["Persia"],
 "MKD":["Macedonia"],"BHS":["The Bahamas"],"GMB":["The Gambia"],
}

def region(r):
    if r["region"] == "Americas":
        return "South America" if r["subregion"] == "South America" else "North America"
    return r["region"]

COLS, ROWS, W, H = 13, math.ceil(len(pool)/13), 220, 150
atlas = Image.new("RGBA", (COLS*W, ROWS*H), (0,0,0,0))
result = []
with tempfile.TemporaryDirectory() as temp, ZipFile(source/"flags.zip") as z:
    prefix = next(x[:-len("us.svg")] for x in z.namelist() if x.endswith("/svg/us.svg"))
    tmp = Path(temp)/"flag.png"
    for i,r in enumerate(pool):
        code = r["cca3"]
        flag = flag_image(z.read(prefix + r["cca2"].lower() + ".svg"), tmp)
        colors = palette(flag)
        flag.thumbnail((W-4,H-4), Image.Resampling.LANCZOS)
        x,y = i%COLS*W, i//COLS*H
        atlas.alpha_composite(flag, (x+(W-flag.width)//2,y+(H-flag.height)//2))
        borders = [b for b in r["borders"] if b not in {"HKG","MAC"}]
        alt = [s for s in r["altSpellings"] if 2 < len(s) <= 80 and s.isascii()]
        known = list(dict.fromkeys([r["cca2"], r["name"]["official"], *aliases.get(code,[]), *alt]))
        result.append(dict(code=code, name=r["name"]["common"],
            aliases=known, continent=region(r), subregion=r["subregion"],
            capital=r["capital"], languages=sorted(r["languages"].values()),
            currencies=sorted(r["currencies"]) or (["USD"] if code=="FSM" else []), lat=r["latlng"][0], lon=r["latlng"][1],
            population=pop[code], area=r["area"], borders=borders, borderNames=[names.get(c,c) for c in borders],
            landlocked=r["landlocked"], colors=colors, flag=i))
atlas.save(out/"flags.webp", lossless=True, method=5)
(out/"countries.json").write_text(json.dumps(result, ensure_ascii=False, separators=(",",":"))+"\n")

def seg_distance(p,a,b):
    dx,dy = b[0]-a[0],b[1]-a[1]
    den=dx*dx+dy*dy
    if not den: return math.hypot(p[0]-a[0],p[1]-a[1])
    t=max(0,min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/den))
    return math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy)
def simplify(points, eps=.11):
    if len(points)<=4: return points
    # Split a closed ring at the opposite side of the first vertex.
    if points[0]==points[-1]:
        mid=max(range(1,len(points)-1),key=lambda i: math.hypot(points[i][0]-points[0][0],points[i][1]-points[0][1]))
        return simplify(points[:mid+1],eps)[:-1]+simplify(points[mid:],eps)
    d,at=max((seg_distance(p,points[0],points[-1]),i) for i,p in enumerate(points[1:-1],1))
    if d>eps:return simplify(points[:at+1],eps)[:-1]+simplify(points[at:],eps)
    return [points[0],points[-1]]
def ring_points(ring):
    clean=simplify(ring)
    if len(clean)<4:clean=ring
    return [[round(lon,2),round(lat,2)] for lon,lat,*_ in clean]
shapes=[]
for f in world["features"]:
    props=f["properties"]
    if props["ADMIN"] == "Antarctica": continue
    code=props["ISO_A3_EH"]
    if code=="-99": code=props["ADM0_A3"]
    coords=f["geometry"]["coordinates"]
    pols=coords if f["geometry"]["type"]=="MultiPolygon" else [coords]
    rings=[ring_points(p[0]) for p in pols if p and len(p[0])>=4]
    if rings: shapes.append({"code":code,"rings":rings})
(out/"map.json").write_text(json.dumps(shapes,separators=(",",":"))+"\n")
shutil.copyfile(source/"countries-LICENSE",out/"ODbL-LICENSE.txt")
print("Countries",len(result),"flag palettes", len([r for r in result if r["colors"]]),"map features",len(shapes))
print("No mapped silhouette:", [r["name"] for r in result if r["code"] not in {s["code"] for s in shapes}])
print("Atlas:",COLS,ROWS,"cells;", "files:",[(p.name,p.stat().st_size) for p in out.iterdir()])
