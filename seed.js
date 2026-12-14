// Начальные данные сайта. Фото — свободные снимки с Wikimedia Commons (CC BY / CC BY-SA / GFDL).
const img = (file, w = 1600) =>
  `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file)}?width=${w}`;

const locations = [
  {
    id: 'issyk-kul', name: 'Иссык-Куль', region: 'Иссык-Кульская обл.',
    lat: 42.648, lng: 77.08, price: 4500, days: 2, difficulty: 'Лёгкая', altitude: 1607,
    short: 'Горное «тёплое озеро», которое никогда не замерзает',
    description: 'Второе по величине высокогорное озеро мира: 182 км в длину, вода цвета бирюзы и снежные хребты Кунгей и Терскей Ала-Тоо по берегам. Пляжи Чолпон-Аты, петроглифы под открытым небом и закаты над водой.',
    image: img('Lake Issyk-Kul, Kyrgyzstan.jpg'),
    gallery: [img('Lake Issyk-Kul, Kyrgyzstan.jpg', 900), img('20141010 Kyrgyzstan 1169 Lake Issyk-Kul (15635724474).jpg', 900), img('Bosteri, Issyk-Kul Lake, June 2022.jpg', 900)],
    credit: 'Bgag, Dan Lundberg, Arthur Dolchenko / Wikimedia Commons'
  },
  {
    id: 'song-kul', name: 'Сон-Куль', region: 'Нарынская обл.',
    lat: 41.83, lng: 75.14, price: 6500, days: 2, difficulty: 'Средняя', altitude: 3016,
    short: 'Высокогорное озеро, юрты и табуны лошадей',
    description: 'Пресное озеро на высоте 3016 м посреди бескрайних джайлоо. Ночёвка в юрточном лагере, кумыс, верховая езда вдоль берега и Млечный Путь, который видно невооружённым глазом.',
    image: img('Song-Kul, Kyrgyzstan (44580008121).jpg'),
    gallery: [img('Song-Kul, Kyrgyzstan (44580008121).jpg', 900), img('Song Köl lake, Kyrgyzstan (30035211076).jpg', 900), img('Riding at Song Kol lake.jpg', 900)],
    credit: 'Ninara, Thomas Depenbusch, Kondephy / Wikimedia Commons'
  },
  {
    id: 'ala-archa', name: 'Ала-Арча', region: 'Чуйская обл.',
    lat: 42.565, lng: 74.483, price: 2500, days: 1, difficulty: 'Лёгкая', altitude: 2150,
    short: 'Национальный парк в 40 минутах от Бишкека',
    description: 'Ущелье с можжевельником, тянь-шанскими елями и ледниками. Тропы к водопаду и к альплагерю Рацека — идеальный первый день акклиматизации.',
    image: img('Ala Archa 1.JPG'),
    gallery: [img('Ala Archa 1.JPG', 900), img('Mountains in the National Park Ala Archa 01.jpg', 900), img('Kyrgyzstan Ala Archa National Park 03.jpg', 900)],
    credit: 'Mass Ave 975, Vitaliknyc / Wikimedia Commons'
  },
  {
    id: 'jeti-oguz', name: 'Джети-Огуз', region: 'Иссык-Кульская обл.',
    lat: 42.331, lng: 78.24, price: 3500, days: 1, difficulty: 'Лёгкая', altitude: 2200,
    short: 'Красные скалы «Семь быков» и «Разбитое сердце»',
    description: 'Ярко-красные скалы из песчаника, долина цветов и горячие источники старого санатория. Одно из самых фотогеничных мест страны.',
    image: img('Jeti-Ögüz Rocks - Issyk-Kul Region, Jeti-Oguz District.jpg'),
    gallery: [img('Jeti-Ögüz Rocks - Issyk-Kul Region, Jeti-Oguz District.jpg', 900), img('Jeti Oguz rock formation and resort.jpg', 900)],
    credit: 'Wikimedia Commons, Firespeaker'
  },
  {
    id: 'skazka', name: 'Каньон Сказка', region: 'Иссык-Кульская обл.',
    lat: 42.16, lng: 77.315, price: 2000, days: 1, difficulty: 'Лёгкая', altitude: 1750,
    short: 'Глиняные замки и драконы на южном берегу',
    description: 'Каньон из выветренных пород, похожих на крепости, драконов и стены Китая. Короткие прогулки и смотровые площадки с видом на Иссык-Куль.',
    image: img('Skazka Canyon, Kyrgyzstan (44573302122).jpg'),
    gallery: [img('Skazka Canyon, Kyrgyzstan (44573302122).jpg', 900)],
    credit: 'Ninara / Wikimedia Commons'
  },
  {
    id: 'altyn-arashan', name: 'Алтын-Арашан', region: 'Иссык-Кульская обл.',
    lat: 42.377, lng: 78.61, price: 5500, days: 2, difficulty: 'Средняя', altitude: 2600,
    short: 'Долина горячих источников под пиком Палатка',
    description: 'Подъём по ущелью (около 15 км пешком или на внедорожнике), ночёвка в юрте и купание в радоновых источниках с видом на ледники.',
    image: img('Altyn Arashan resort, Kyrgyzstan.jpg'),
    gallery: [img('Altyn Arashan resort, Kyrgyzstan.jpg', 900), img('Yurts in Altyn Arashan, Kyrgyzstan.jpg', 900)],
    credit: 'Adam Harangozó / Wikimedia Commons'
  },
  {
    id: 'ala-kul', name: 'Озеро Ала-Куль', region: 'Иссык-Кульская обл.',
    lat: 42.285, lng: 78.55, price: 7500, days: 3, difficulty: 'Сложная', altitude: 3532,
    short: 'Бирюзовое озеро и перевал на 3860 м',
    description: 'Легендарный трек: подъём через лес и морены к ледниковому озеру, затем перевал Ала-Куль и спуск в Алтын-Арашан. Нужна хорошая физическая форма.',
    image: img('AlaKol.jpg'),
    gallery: [img('AlaKol.jpg', 900), img('Karakol-Ala-Kul.jpg', 900)],
    credit: 'Wikimedia Commons'
  },
  {
    id: 'karakol', name: 'Каракол', region: 'Иссык-Кульская обл.',
    lat: 42.49, lng: 78.39, price: 3000, days: 1, difficulty: 'Лёгкая', altitude: 1770,
    short: 'Город у подножия Терскей Ала-Тоо',
    description: 'Деревянная Свято-Троицкая церковь, дунганская мечеть без единого гвоздя, ашлям-фу и старт большинства треков восточного Иссык-Куля.',
    image: img('Pik Karakolskiy.JPG'),
    gallery: [img('Pik Karakolskiy.JPG', 900), img('Tian Shan in Kyrgyzstan 02.jpg', 900)],
    credit: 'Wikimedia Commons, Bgag'
  },
  {
    id: 'tash-rabat', name: 'Таш-Рабат', region: 'Нарынская обл.',
    lat: 40.823, lng: 75.289, price: 6000, days: 2, difficulty: 'Средняя', altitude: 3200,
    short: 'Каменный караван-сарай Великого Шёлкового пути',
    description: 'Загадочный каменный караван-сарай XV века в глухой горной долине. Рядом юрточный лагерь и маршрут к озеру Чатыр-Куль у границы с Китаем.',
    image: img('Tash Rabat.JPG'),
    gallery: [img('Tash Rabat.JPG', 900), img('Tash Rabat in mountains.jpg', 900)],
    credit: 'WikiTofu, Firespeaker / Wikimedia Commons'
  },
  {
    id: 'burana', name: 'Башня Бурана', region: 'Чуйская обл.',
    lat: 42.746, lng: 75.25, price: 1500, days: 1, difficulty: 'Лёгкая', altitude: 750,
    short: 'Минарет древнего Баласагуна и балбалы',
    description: 'Минарет XI века — всё, что осталось от столицы Караханидов. Поле каменных балбалов, винтовая лестница наверх и вид на Чуйскую долину.',
    image: img('Burana Tower, Kyrgyzstan 01.jpg'),
    gallery: [img('Burana Tower, Kyrgyzstan 01.jpg', 900), img('Burana Tower 03.jpg', 900)],
    credit: 'Bgag, Adam Harangozó / Wikimedia Commons'
  },
  {
    id: 'sary-chelek', name: 'Сары-Челек', region: 'Джалал-Абадская обл.',
    lat: 41.877, lng: 71.982, price: 6500, days: 2, difficulty: 'Средняя', altitude: 1873,
    short: 'Биосферный заповедник и семь озёр',
    description: 'Глубокое озеро среди хвойных и ореховых лесов, лодка по зеркальной воде и тропы к соседним озёрам заповедника.',
    image: img('Sary Chelek Lake.jpg'),
    gallery: [img('Sary Chelek Lake.jpg', 900), img('Sary Chelek Nature Reserve.jpg', 900)],
    credit: 'Kondephy / Wikimedia Commons'
  },
  {
    id: 'arslanbob', name: 'Арсланбоб', region: 'Джалал-Абадская обл.',
    lat: 41.337, lng: 72.927, price: 4000, days: 2, difficulty: 'Средняя', altitude: 1600,
    short: 'Крупнейший в мире реликтовый ореховый лес',
    description: 'Гостевые дома в узбекском селе, ореховые рощи, большой (80 м) и малый водопады, конные прогулки к священным местам.',
    image: img('Walnut forest Arslanbob.jpg'),
    gallery: [img('Walnut forest Arslanbob.jpg', 900), img('Arslanbob way to large waterfall.jpg', 900)],
    credit: 'Ekrem Canli, Kondephy / Wikimedia Commons'
  },
  {
    id: 'sulaiman-too', name: 'Сулайман-Тоо', region: 'г. Ош',
    lat: 40.527, lng: 72.785, price: 1500, days: 1, difficulty: 'Лёгкая', altitude: 1175,
    short: 'Священная гора в центре Оша, объект ЮНЕСКО',
    description: 'Гора с пещерами, петроглифами и музеем внутри скалы. Подъём занимает 20 минут, а сверху виден весь древний Ош.',
    image: img('Osh 03-2016 img02 Sulayman Mountain.jpg'),
    gallery: [img('Osh 03-2016 img02 Sulayman Mountain.jpg', 900), img('View of Osh from Sulayman Mountain 4.jpg', 900)],
    credit: 'A.Savin, Adam Harangozó / Wikimedia Commons'
  },
  {
    id: 'lenin-peak', name: 'Пик Ленина (БЛ)', region: 'Ошская обл.',
    lat: 39.52, lng: 72.87, price: 14000, days: 4, difficulty: 'Экстрим', altitude: 3600,
    short: 'Базовый лагерь у семитысячника на Памире',
    description: 'Поляна Ачик-Таш у подножия семитысячника. Треккинг к перевалу Путешественников, озеро Тулпар-Куль и ночёвки в экспедиционном лагере.',
    image: img('Lenin peak from Sary-mogol.jpg'),
    gallery: [img('Lenin peak from Sary-mogol.jpg', 900), img('The Pamirs with Lenin Peak from Sary-Tash.jpg', 900)],
    credit: 'Nihongarden / Wikimedia Commons'
  }
];

const tours = [
  {
    id: 'heart-of-tian-shan', title: 'Сердце Тянь-Шаня', subtitle: 'Кольцо вокруг Иссык-Куля',
    locationIds: ['burana', 'skazka', 'jeti-oguz', 'karakol', 'altyn-arashan'],
    days: 5, price: 38000, difficulty: 'Средняя', image: img('Jeti-Ögüz Rocks - Issyk-Kul Region, Jeti-Oguz District.jpg'),
    description: 'Классика Кыргызстана за пять дней: древний минарет, глиняные замки Сказки, красные скалы Джети-Огуза и горячие источники Алтын-Арашана.',
    includes: ['Трансфер на внедорожнике', 'Гид-проводник', 'Проживание (гестхаусы и юрта)', 'Завтраки и ужины'],
    featured: true
  },
  {
    id: 'song-kul-yurt', title: 'Ночь на Сон-Куле', subtitle: 'Юрты, лошади и звёзды',
    locationIds: ['burana', 'song-kul', 'tash-rabat'],
    days: 4, price: 29000, difficulty: 'Средняя', image: img('Song-Kul, Kyrgyzstan (44580008121).jpg'),
    description: 'Переезд через перевалы на высокогорное озеро, жизнь кочевников в юрточном лагере и каменный караван-сарай Таш-Рабат.',
    includes: ['Трансфер', 'Конная прогулка 3 часа', 'Юрточный лагерь', 'Полный пансион'],
    featured: true
  },
  {
    id: 'ala-kul-trek', title: 'Трек Ала-Куль', subtitle: 'Для тех, кто любит высоту',
    locationIds: ['karakol', 'ala-kul', 'altyn-arashan'],
    days: 4, price: 34000, difficulty: 'Сложная', image: img('AlaKol.jpg'),
    description: 'Самый красивый пеший маршрут страны: бирюзовое озеро на 3532 м, перевал 3860 м и спуск к горячим источникам.',
    includes: ['Горный гид', 'Палатки и снаряжение', 'Портеры по запросу', 'Питание на маршруте'],
    featured: true
  },
  {
    id: 'south-walnuts', title: 'Орехи и озёра Юга', subtitle: 'Ош · Арсланбоб · Сары-Челек',
    locationIds: ['sulaiman-too', 'arslanbob', 'sary-chelek'],
    days: 5, price: 36000, difficulty: 'Средняя', image: img('Sary Chelek Lake.jpg'),
    description: 'Древний Ош и его священная гора, реликтовый ореховый лес и изумрудные озёра заповедника Сары-Челек.',
    includes: ['Трансфер', 'Гостевые дома', 'Гид', 'Входные билеты']
  },
  {
    id: 'lenin-base', title: 'Под пиком Ленина', subtitle: 'Памир и базовый лагерь',
    locationIds: ['sulaiman-too', 'lenin-peak'],
    days: 6, price: 62000, difficulty: 'Экстрим', image: img('Lenin peak from Sary-mogol.jpg'),
    description: 'Высокогорная экспедиция: Памирский тракт, базовый лагерь Ачик-Таш и акклиматизационные выходы выше 4000 м.',
    includes: ['Внедорожник 4×4', 'Горный гид', 'Лагерь с питанием', 'Регистрация в погранзоне']
  },
  {
    id: 'ala-archa-day', title: 'Один день в Ала-Арче', subtitle: 'Горы рядом с Бишкеком',
    locationIds: ['ala-archa'],
    days: 1, price: 4500, difficulty: 'Лёгкая', image: img('Ala Archa 1.JPG'),
    description: 'Однодневная прогулка к водопаду в национальном парке: ели, ледники и пикник у реки.',
    includes: ['Трансфер из Бишкека', 'Гид', 'Пикник']
  }
];

const cars = [
  {
    id: 'lc200', name: 'Toyota Land Cruiser 200', type: 'Внедорожник', seats: 7, transmission: 'Автомат',
    fuel: 'Бензин', drive: '4×4', pricePerDay: 9000, driverPerDay: 3500,
    image: img('Toyota Land Cruiser 200 4.5 VX V8 Pacific Blue Metallic with 2nd facelift front.jpg', 1200),
    description: 'Флагман для гор: перевалы, броды и грунтовки до Сон-Куля и Таш-Рабата. Багажник на 7 человек со снаряжением.',
    features: ['Полный привод', 'Шноркель', 'Холодильник', 'Запасное колесо ×2']
  },
  {
    id: 'rav4', name: 'Toyota RAV4', type: 'Кроссовер', seats: 5, transmission: 'Автомат',
    fuel: 'Бензин', drive: 'AWD', pricePerDay: 5500, driverPerDay: 3000,
    image: img('Toyota rav4 xa50 grey (1).jpg', 1200),
    description: 'Экономичный и комфортный для кольца вокруг Иссык-Куля и поездок по асфальту с выездами на лёгкие грунтовки.',
    features: ['AWD', 'CarPlay', 'Круиз-контроль']
  },
  {
    id: 'niva', name: 'Lada Niva Legend', type: 'Внедорожник', seats: 4, transmission: 'Механика',
    fuel: 'Бензин', drive: '4×4', pricePerDay: 3000, driverPerDay: 2500,
    image: img('2023 Lada Niva Legend black front.jpg', 1200),
    description: 'Неубиваемая классика для приключений: проходит там, где другие разворачиваются. Самый бюджетный способ попасть в горы.',
    features: ['Понижающая передача', 'Блокировка', 'Простой ремонт']
  },
  {
    id: 'sprinter', name: 'Mercedes-Benz Sprinter', type: 'Микроавтобус', seats: 18, transmission: 'Механика',
    fuel: 'Дизель', drive: 'Задний', pricePerDay: 12000, driverPerDay: 0, driverOnly: true,
    image: img('Minibus Mercedes-Benz Sprinter, Jan Žipek.jpg', 1200),
    description: 'Для групп и корпоративов: только с опытным водителем. Удобные кресла, кондиционер и место под рюкзаки.',
    features: ['Только с водителем', 'Кондиционер', 'До 18 пассажиров']
  }
];

module.exports = { locations, tours, cars, img };
