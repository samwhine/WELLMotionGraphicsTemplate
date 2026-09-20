from pathlib import Path

BASE = "https://well-motion-graphics-template.vercel.app"
TEMPLATE_SLUGS = [
    "smooth-text-reveal", "kinetic-split-text", "blur-scale", "elastic-text", "text-scramble",
    "mask-reveal", "word-cascade", "character-wave", "text-stretch", "editorial-title",
    "instagram-mention", "instagram-follow", "tiktok-comment", "youtube-subscribe", "x-post", "instagram-story",
    "imessage", "whatsapp", "instagram-dm", "discord-chat", "generic-chat",
    "ios-notification", "android-notification", "payment-notification", "message-notification",
    "toggle", "button-click", "search-bar", "loading", "progress",
    "logo-reveal", "logo-morph", "logo-bounce", "logo-mask",
    "photo-reveal", "parallax", "photo-stack", "bento-gallery",
    "liquid-gradient", "aurora", "moving-lines", "particle-field", "noise-gradient", "morphing-blobs", "kaleidoscope",
    "counter", "progress-ring", "animated-chart", "stats-card", "dashboard-reveal",
]
TOOL_SLUGS = ["text-lab", "chat-lab", "notification-lab", "background-lab"]

urls = ["/", "/templates", "/tools"]
urls += [f"/templates/{slug}" for slug in TEMPLATE_SLUGS]
urls += [f"/tools/{slug}" for slug in TOOL_SLUGS]

xml = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
xml += [f"  <url><loc>{BASE}{url}</loc></url>" for url in urls]
xml.append("</urlset>")
Path("client/public/sitemap.xml").write_text("\n".join(xml) + "\n", encoding="utf-8")
print(f"Generated {len(urls)} sitemap URLs")
