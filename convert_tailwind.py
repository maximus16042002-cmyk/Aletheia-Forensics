import re
import json

with open(r'C:\Users\amrit\.gemini\antigravity\brain\dde6cd19-cc80-4d36-91f7-e0a246d195cd\scratch\stitch_screens\Login - Aletheia.html', 'r', encoding='utf-8') as f:
    content = f.read()

config_str = re.search(r'tailwind\.config = (\{.*?\});\s*</script>', content, re.DOTALL).group(1)
import ast
# We need to convert it to valid JSON because JS object literal keys might not be quoted, but actually they are quoted in this output. Wait, I can just write a quick parser for the colors and fonts.
colors_match = re.search(r'"colors": \{(.*?)\}', config_str, re.DOTALL)
css_vars = []
if colors_match:
    for line in colors_match.group(1).split('\n'):
        line = line.strip()
        if ':' in line:
            parts = line.split(':')
            k = parts[0].strip().strip('"')
            v = parts[1].strip().strip('",')
            css_vars.append(f"  --color-{k}: {v};")

# Fonts
css_vars.append("  --font-display-lg: 'Inter', sans-serif;")
css_vars.append("  --font-headline-lg: 'Inter', sans-serif;")
css_vars.append("  --font-body-lg: 'Inter', sans-serif;")
css_vars.append("  --font-headline-lg-mobile: 'Inter', sans-serif;")
css_vars.append("  --font-body-md: 'Inter', sans-serif;")
css_vars.append("  --font-label-caps: 'JetBrains Mono', monospace;")
css_vars.append("  --font-headline-md: 'Inter', sans-serif;")
css_vars.append("  --font-code-sm: 'JetBrains Mono', monospace;")

css_text = "@theme {\n" + "\n".join(css_vars) + "\n}\n"

with open(r'd:\CDX\frontend\src\index.css', 'r', encoding='utf-8') as f:
    existing_css = f.read()

# Replace the existing @theme block
if '@theme' in existing_css:
    new_css = re.sub(r'@theme\s*\{.*?\}', css_text, existing_css, flags=re.DOTALL)
else:
    new_css = existing_css + "\n" + css_text

with open(r'd:\CDX\frontend\src\index.css', 'w', encoding='utf-8') as f:
    f.write(new_css)

print("Updated index.css")
