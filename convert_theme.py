import re
import json

with open(r'C:\Users\amrit\.gemini\antigravity\brain\dde6cd19-cc80-4d36-91f7-e0a246d195cd\scratch\stitch_screens\Login - Aletheia.html', 'r', encoding='utf-8') as f:
    content = f.read()

match = re.search(r'tailwind\.config\s*=\s*(\{.*?\});', content, re.DOTALL)
if match:
    config_str = match.group(1)
    # The string might not be strict JSON, but let's try
    # It has unquoted keys maybe? No, in Stitch it uses quotes for keys
    try:
        config = json.loads(config_str)
        theme = config.get('theme', {}).get('extend', {})
        colors = theme.get('colors', {})
        
        css_vars = []
        for k, v in colors.items():
            css_vars.append(f"  --color-{k}: {v};")
            
        print('\n'.join(css_vars))
    except Exception as e:
        print("Error parsing:", e)
        # fallback string manipulation
        colors_match = re.search(r'"colors":\s*\{(.*?)\}', config_str, re.DOTALL)
        if colors_match:
            lines = colors_match.group(1).split('\n')
            for line in lines:
                if ':' in line:
                    parts = line.split(':')
                    k = parts[0].strip().strip('"')
                    v = parts[1].strip().strip('",')
                    print(f"  --color-{k}: {v};")
