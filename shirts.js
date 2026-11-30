(function () {
  const SHIRTS_FEED = 'https://feedgen.adams-paul.workers.dev/iai-ebay';

  function cleanTitle(str) {
    return String(str || 'Shirt')
      .replace(/[\p{Extended_Pictographic}\u200d\ufe0f]/gu, '')
      .replace(/\s{2,}/g, ' ')
      .trim();
  }

  function decodeHtml(str) {
    const t = document.createElement('textarea');
    t.innerHTML = str || '';
    return t.value;
  }

  function extractImg(html) {
    if (!html) return '';
    const decoded = decodeHtml(html);
    const m = decoded.match(/<img[^>]+src=["']([^"']+)["']/i);
    return m ? m[1] : '';
  }

  async function loadShirts(container) {
    const limit = parseInt(container.dataset.limit || '2', 10);
    try {
      const res = await fetch(SHIRTS_FEED);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const rawText = await res.text();
      let items = [];

      if (rawText.trim().startsWith('{') || rawText.trim().startsWith('[')) {
        const data = JSON.parse(rawText);
        const rawItems = Array.isArray(data) ? data : (data.items || []);
        items = rawItems.map(it => ({
          title: cleanTitle(it.title),
          link: it.url || it.link || '#',
          image: it.imageUrl || it.image || it.thumbnail || extractImg(it.content_html || it.description || it.summary || '')
        }));
      } else {
        const safeXml = rawText.replace(/&(?!amp;|lt;|gt;|quot;|apos;|#\d+;|#x[0-9a-fA-F]+;)/g, '&');
        let doc = new DOMParser().parseFromString(safeXml, 'text/xml');
        let entries = Array.from(doc.querySelectorAll('item, entry'));

        if (doc.querySelector('parsererror') || entries.length < 2) {
          const safeHtml = rawText.replace(/<(\/?)link\b/gi, '<$1x-link');
          const htmlDoc = new DOMParser().parseFromString(safeHtml, 'text/html');
          const htmlEntries = Array.from(htmlDoc.querySelectorAll('item, entry'));
          if (htmlEntries.length > entries.length) entries = htmlEntries;
        }

        items = entries.map(entry => {
          const linkTag = entry.querySelector('link, x-link');
          const link = (linkTag?.getAttribute('href') || linkTag?.textContent || '').trim() || '#';
          const descEl = entry.querySelector('description, summary, content');
          const rawDesc = (descEl?.textContent || '') + ' ' + (descEl?.innerHTML || '');

          let imgUrl = '';
          const mediaEl = entry.querySelector('[url]');
          if (mediaEl) imgUrl = mediaEl.getAttribute('url') || '';
          if (!imgUrl) {
            const directImg = entry.querySelector('img');
            if (directImg) imgUrl = directImg.getAttribute('src') || '';
          }
          if (!imgUrl) imgUrl = extractImg(rawDesc);

          return {
            title: cleanTitle(decodeHtml(entry.querySelector('title')?.textContent || 'Shirt')),
            link: link,
            image: imgUrl
          };
        });
      }

      const subset = items.slice(0, limit);
      if (!subset.length) {
        container.innerHTML = '<p>No shirts available at the moment.</p>';
        return;
      }

      container.innerHTML = '';

      // Home Page layout (titles on left, 1st image on right hugging middle)
      if (limit <= 2) {
        const grid = document.createElement('div');
        grid.className = 'section-grid';

        const leftCol = document.createElement('div');
        leftCol.className = 'col-left';

        subset.forEach(item => {
          const p = document.createElement('p');
          const a = document.createElement('a');
          a.href = item.link;
          a.target = '_blank';
          a.rel = 'noopener noreferrer';
          a.textContent = item.title;
          p.appendChild(a);
          leftCol.appendChild(p);
        });

        const rightCol = document.createElement('div');
        rightCol.className = 'col-right';

        if (subset[0] && subset[0].image) {
          const imgLink = document.createElement('a');
          imgLink.href = subset[0].link;
          imgLink.target = '_blank';
          imgLink.rel = 'noopener noreferrer';
          const img = document.createElement('img');
          img.src = subset[0].image;
          img.alt = subset[0].title;
          imgLink.appendChild(img);
          rightCol.appendChild(imgLink);
        }

        grid.appendChild(leftCol);
        grid.appendChild(rightCol);
        container.appendChild(grid);
        return;
      }

      // /shirts page layout (all items, no divider lines, no dates)
      subset.forEach(item => {
        const row = document.createElement('div');
        row.className = 'shirt-item';

        const textCol = document.createElement('div');
        textCol.className = 'shirt-text';

        const titleP = document.createElement('p');
        const a = document.createElement('a');
        a.href = item.link;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.textContent = item.title;
        titleP.appendChild(a);
        textCol.appendChild(titleP);
        row.appendChild(textCol);

        if (item.image) {
          const imgCol = document.createElement('div');
          imgCol.className = 'shirt-image';
          const imgLink = document.createElement('a');
          imgLink.href = item.link;
          imgLink.target = '_blank';
          imgLink.rel = 'noopener noreferrer';
          const img = document.createElement('img');
          img.src = item.image;
          img.alt = item.title;
          imgLink.appendChild(img);
          imgCol.appendChild(imgLink);
          row.appendChild(imgCol);
        }

        container.appendChild(row);
      });
    } catch (err) {
      container.innerHTML = '<p>Unable to load shirts right now.</p>';
    }
  }

  const target = document.getElementById('shirts-feed');
  if (target) loadShirts(target);
})();
