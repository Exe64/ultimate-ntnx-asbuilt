# Built from the repository root, so the page shares the tool's logo and banner.
FROM nginx:stable-alpine
COPY site/index.html site/style.css site/site.js /usr/share/nginx/html/
COPY site/fonts /usr/share/nginx/html/fonts
COPY assets/logo.png assets/banner.jpg assets/kofi.png /usr/share/nginx/html/assets/
COPY doc/screenshots /usr/share/nginx/html/screenshots/
# Some files are 0600 in a checkout made with a strict umask: nginx must still read them.
RUN chmod -R a+rX /usr/share/nginx/html
