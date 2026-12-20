import json
import re
import sys
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path

MAIN_CHANNEL = 'UCWHkCLQgznePTlZxwkASnGw'
MUSIC_CHANNEL = 'UCb25KcHfT249totZpGQ342A'
NS = {'a': 'http://www.w3.org/2005/Atom', 'yt': 'http://www.youtube.com/xml/schemas/2015'}
OUT = Path(__file__).resolve().parent.parent / 'data' / 'feeds.json'
LIVE = re.compile(r'\b(live|direct|stream|rediffusion|replay)\b', re.I)

def get(url):
    request = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0', 'Accept-Language': 'fr-FR'})
    with urllib.request.urlopen(request, timeout=20) as response:
        return response.read().decode('utf-8')

def feed(query):
    root = ET.fromstring(get(f'https://www.youtube.com/feeds/videos.xml?{query}'))
    items = [{
        'id': entry.findtext('yt:videoId', namespaces=NS),
        'title': entry.findtext('a:title', namespaces=NS),
        'published': entry.findtext('a:published', namespaces=NS),
        'url': entry.find('a:link', NS).get('href'),
    } for entry in root.findall('a:entry', NS)]
    return root.findtext('a:title', namespaces=NS), items

def latest_main():
    _, items = feed(f'channel_id={MAIN_CHANNEL}')
    video = next(i for i in items if '/shorts/' not in i['url'] and not LIVE.search(i['title']))
    live = next(i for i in items if LIVE.search(i['title']))
    return {'video': video, 'live': live}

def latest_release():
    page = get(f'https://www.youtube.com/channel/{MUSIC_CHANNEL}/releases')
    playlists = list(dict.fromkeys(re.findall(r'OLAK5uy_[\w-]+', page)))
    releases = []
    for playlist in playlists:
        title, tracks = feed(f'playlist_id={playlist}')
        if not tracks:
            continue
        releases.append({
            'id': tracks[0]['id'],
            'title': title,
            'published': min(t['published'] for t in tracks),
            'url': f"https://www.youtube.com/watch?v={tracks[0]['id']}&list={playlist}",
        })
    if not releases:
        raise RuntimeError('aucune sortie trouvée sur la chaîne Topic')
    return {'music': max(releases, key=lambda r: r['published'])}

def main():
    data = json.loads(OUT.read_text(encoding='utf-8')) if OUT.exists() else {}
    failed = False
    for part in (latest_main, latest_release):
        try:
            result = part()
            assert all(item['id'] and item['title'] for item in result.values())
            data.update(result)
        except Exception as error:
            failed = True
            print(f'{part.__name__} : {error!r}', file=sys.stderr)
    OUT.parent.mkdir(exist_ok=True)
    OUT.write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print(json.dumps(data, ensure_ascii=False, indent=2))
    return 1 if failed else 0

if __name__ == '__main__':
    sys.exit(main())
