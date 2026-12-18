const patternLoadError = document.getElementById('patternLoadError');

function showPatternError(message) {
  if (!patternLoadError) return;
  patternLoadError.textContent = message;
  patternLoadError.classList.remove('d-none');
}

function setPatternImage(id, src, alt) {
  const image = document.getElementById(id);
  if (!image) return;

  if (typeof src !== 'string' || !src.trim()) {
    image.parentElement.hidden = true;
    return;
  }

  image.alt = alt;
  image.addEventListener('error', () => {
    image.parentElement.hidden = true;
    showPatternError('Some pattern images are unavailable.');
  }, { once: true });
  image.src = src;
}

async function loadPattern() {
  const type = new URLSearchParams(window.location.search).get('type');
  const title = document.getElementById('patternTitle');

  try {
    const response = await fetch('./data/patterns.json');
    if (!response.ok) {
      throw new Error('Pattern information could not be loaded. Please try again later.');
    }

    const patterns = await response.json();
    const pattern = type && patterns && typeof patterns === 'object' &&
      Object.prototype.hasOwnProperty.call(patterns, type) ? patterns[type] : null;
    if (!pattern || typeof pattern !== 'object') {
      throw new Error('This tile pattern could not be found.');
    }

    title.textContent = pattern.title || 'Tile Pattern';
    document.getElementById('patternMultiplier').textContent = pattern.multiplierDisplay || 'Not specified';
    document.getElementById('patternDifficulty').textContent = pattern.difficulty || 'Not specified';
    document.getElementById('patternUsage').textContent = pattern.bestUsedFor || 'Not specified';
    document.getElementById('patternDesc').textContent = pattern.description || 'Description coming soon.';

    setPatternImage('patternHero', pattern.heroImage, `${pattern.title || 'Tile pattern'} - main image`);
    setPatternImage('patternExample', pattern.exampleImage, `${pattern.title || 'Tile pattern'} - example 1`);
    setPatternImage('patternExample2', pattern.exampleImage2, `${pattern.title || 'Tile pattern'} - example 2`);
    setPatternImage('patternExample3', pattern.exampleImage3, `${pattern.title || 'Tile pattern'} - example 3`);
  } catch (error) {
    title.textContent = 'Pattern Details';
    showPatternError(error.message || 'Pattern information could not be loaded. Please try again later.');
    console.error('Pattern data error:', error);
  }
}

loadPattern();
