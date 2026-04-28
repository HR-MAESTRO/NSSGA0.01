const fs = require('fs');
let html = fs.readFileSync('Index_original.html', 'utf8');

const css = `
    .state-assoc-container {
      display: flex;
      gap: 20px;
      margin-top: 20px;
      height: 700px;
    }

    .state-assoc-map-box {
      flex: 2;
      border: 1px solid #ccc;
      border-radius: 12px;
      overflow: hidden;
      box-shadow: 0 4px 12px rgba(0,0,0,0.1);
      background: #eee;
      min-height: 500px;
    }

    .state-assoc-info-panel {
      flex: 1;
      background: #fdfdfd;
      border: 1px solid #ddd;
      border-radius: 12px;
      padding: 20px;
      overflow-y: auto;
      box-shadow: 0 4px 12px rgba(0,0,0,0.05);
    }

    .assoc-card {
      background: #fff;
      border: 1px solid #eee;
      border-radius: 10px;
      padding: 16px;
      margin-bottom: 16px;
      transition: transform 0.2s, box-shadow 0.2s;
    }

    .assoc-card:hover {
      transform: translateY(-2px);
      box-shadow: 0 4px 12px rgba(0,0,0,0.1);
    }

    .assoc-logo-marker {
      border: 2px solid #002D62;
      border-radius: 50%;
      background: #fff;
      overflow: hidden;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 2px 6px rgba(0,0,0,0.3);
    }

    .assoc-logo-marker img {
      width: 100%;
      height: 100%;
      object-fit: contain;
    }
`;

// Inject after #quantitySection { ... }
const marker = /#quantitySection\s*{[^}]*}/;
html = html.replace(marker, (match) => match + css);

fs.writeFileSync('Index_original.html', html, 'utf8');
console.log('Injected State Associations CSS');
