"""Sofia Sans draws Cyrillic in its Bulgarian forms unless the text is tagged Russian.
This makes the standard forms the default, so Ukrainian text looks right everywhere.
Run once after updating the font: pip install fonttools brotli && python3 tools/fix-cyrillic.py"""
from fontTools.ttLib import TTFont
import shutil

for family in ("sofia-sans", "sofia-sans-extra-condensed"):
    src = f"node_modules/@fontsource-variable/{family}"
    shutil.copy(f"{src}/LICENSE", f"src/fonts/{family}-LICENSE")
    for subset in ("cyrillic", "latin"):
        name = f"{family}-{subset}-wght-normal.woff2"
        font = TTFont(f"{src}/files/{name}")
        if subset == "cyrillic":
            gsub = font["GSUB"].table
            forms = {}
            for rec in gsub.FeatureList.FeatureRecord:
                if rec.FeatureTag == "locl":
                    for i in rec.Feature.LookupListIndex:
                        for st in gsub.LookupList.Lookup[i].SubTable:
                            forms.update(getattr(getattr(st, "ExtSubTable", st), "mapping", {}))
            for table in font["cmap"].tables:
                table.cmap = {c: forms.get(g, g) for c, g in table.cmap.items()}
            print(name, len(forms), "forms replaced")
        font.flavor = "woff2"
        font.save(f"src/fonts/{name}")
