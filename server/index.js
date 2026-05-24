import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { v4 as uuidv4 } from 'uuid';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3002;
const DATA_FILE = path.join(__dirname, 'presets.json');

app.use(cors());
app.use(express.json());

const readPresets = () => {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const data = fs.readFileSync(DATA_FILE, 'utf-8');
      return JSON.parse(data);
    }
  } catch (error) {
    console.error('Error reading presets:', error);
  }
  return [];
};

const writePresets = (presets) => {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(presets, null, 2));
  } catch (error) {
    console.error('Error writing presets:', error);
  }
};

app.get('/api/presets', (req, res) => {
  const presets = readPresets();
  res.json(presets);
});

app.post('/api/presets', (req, res) => {
  const { name, modules, connections } = req.body;
  
  if (!name || !modules) {
    return res.status(400).json({ error: 'Name and modules are required' });
  }

  const presets = readPresets();
  const newPreset = {
    id: uuidv4(),
    name,
    createdAt: Date.now(),
    modules,
    connections: connections || [],
  };

  presets.push(newPreset);
  writePresets(presets);
  
  res.json(newPreset);
});

app.put('/api/presets/:id', (req, res) => {
  const { id } = req.params;
  const { name, modules, connections } = req.body;
  
  const presets = readPresets();
  const index = presets.findIndex((p) => p.id === id);
  
  if (index === -1) {
    return res.status(404).json({ error: 'Preset not found' });
  }

  presets[index] = {
    ...presets[index],
    name: name || presets[index].name,
    modules: modules || presets[index].modules,
    connections: connections !== undefined ? connections : presets[index].connections,
  };

  writePresets(presets);
  res.json(presets[index]);
});

app.delete('/api/presets/:id', (req, res) => {
  const { id } = req.params;
  const presets = readPresets();
  const filtered = presets.filter((p) => p.id !== id);
  
  if (filtered.length === presets.length) {
    return res.status(404).json({ error: 'Preset not found' });
  }

  writePresets(filtered);
  res.json({ success: true });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
