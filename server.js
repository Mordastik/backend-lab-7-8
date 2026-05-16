const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = 5000;

// Налаштування CORS та парсингу JSON
app.use(cors());
app.use(express.json());

// Робимо папку uploads статичною, щоб фронтенд міг читати з неї картинки
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Налаштування Multer для збереження файлів у папку uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = './uploads';
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir); // Створюємо папку, якщо її немає
    }
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    // Генеруємо унікальне ім'я файлу (час + оригінальне розширення)
    cb(null, Date.now() + path.extname(file.originalname));
  }
});

const upload = multer({ storage });

// Наша "база даних" у пам'яті
let inventory = [];
let nextId = 1;

// --- РОУТИ ---

// 1. Отримати весь інвентар
app.get('/inventory', (req, res) => {
  res.json(inventory);
});

// 2. Отримати конкретну позицію
app.get('/inventory/:id', (req, res) => {
  const item = inventory.find(i => i.id === parseInt(req.params.id));
  if (!item) return res.status(404).json({ message: 'Не знайдено' });
  res.json(item);
});

// 3. Створити нову позицію (з фото)
app.post('/register', upload.single('photo'), (req, res) => {
  const { inventory_name, description } = req.body;
  
  const newItem = {
    id: nextId++,
    inventory_name,
    description: description || '',
    photo_url: req.file ? `http://localhost:${PORT}/uploads/${req.file.filename}` : null
  };
  
  inventory.push(newItem);
  res.status(201).json(newItem);
});

// 4. Оновити текстові дані (JSON)
app.put('/inventory/:id', (req, res) => {
  const { inventory_name, description } = req.body;
  const item = inventory.find(i => i.id === parseInt(req.params.id));
  
  if (!item) return res.status(404).json({ message: 'Не знайдено' });

  if (inventory_name) item.inventory_name = inventory_name;
  if (description !== undefined) item.description = description;

  res.json(item);
});

// 5. Оновити тільки фото
app.put('/inventory/:id/photo', upload.single('photo'), (req, res) => {
  const item = inventory.find(i => i.id === parseInt(req.params.id));
  
  if (!item) return res.status(404).json({ message: 'Не знайдено' });

  if (req.file) {
    item.photo_url = `http://localhost:${PORT}/uploads/${req.file.filename}`;
  }

  res.json(item);
});

// 6. Видалити позицію
app.delete('/inventory/:id', (req, res) => {
  const index = inventory.findIndex(i => i.id === parseInt(req.params.id));
  if (index === -1) return res.status(404).json({ message: 'Не знайдено' });

  inventory.splice(index, 1);
  res.status(200).json({ message: 'Успішно видалено' });
});

// Запуск сервера
app.listen(PORT, () => {
  console.log(`Бекенд сервер запущено на http://localhost:${PORT}`);
});