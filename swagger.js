// OpenAPI 3 спецификация + тёмная тема Swagger UI
const bearer = [{ bearerAuth: [] }];
const json = (schema) => ({ 'application/json': { schema } });
const ref = (n) => ({ $ref: '#/components/schemas/' + n });
const ok = (schema, d = 'OK') => ({ description: d, content: json(schema) });
const err = { description: 'Ошибка', content: json(ref('Error')) };
const idParam = (d = 'Идентификатор') => [{ name: 'id', in: 'path', required: true, schema: { type: 'string' }, description: d }];
const difficulty = { type: 'string', enum: ['Лёгкая', 'Средняя', 'Сложная', 'Экстрим'] };

function crud(kind, schema, tag, title) {
  return {
    [`/api/admin/${kind}`]: {
      post: { tags: [tag], summary: `Создать: ${title}`, security: bearer, requestBody: { required: true, content: json(ref(schema)) }, responses: { 201: ok(ref(schema), 'Создано'), 400: err, 401: err, 403: err } }
    },
    [`/api/admin/${kind}/{id}`]: {
      put: { tags: [tag], summary: `Изменить: ${title}`, security: bearer, parameters: idParam(), requestBody: { required: true, content: json(ref(schema)) }, responses: { 200: ok(ref(schema)), 404: err } },
      delete: { tags: [tag], summary: `Удалить: ${title}`, security: bearer, parameters: idParam(), responses: { 200: ok({ type: 'object', properties: { ok: { type: 'boolean' } } }), 404: err } }
    }
  };
}

const spec = {
  openapi: '3.0.3',
  info: {
    title: 'ALA-TOO Travel API',
    version: '1.0.0',
    description: 'API сайта путешествий по Кыргызстану: каталог туров и локаций, конструктор маршрута с расчётом цены, аренда авто, бронирования, регистрация с подтверждением почты, вход через Google и админ-панель.\n\n**Как попробовать закрытые методы:** выполните `POST /api/auth/login` (админ: `admin@alatoo.kg` / `admin123`), скопируйте `token` и нажмите кнопку **Authorize** справа вверху.'
  },
  servers: [{ url: '/', description: 'Этот сервер' }],
  tags: [
    { name: 'Auth', description: 'Регистрация, подтверждение почты, вход' },
    { name: 'Tours', description: 'Готовые туры' },
    { name: 'Locations', description: 'Локации и места на карте' },
    { name: 'Cars', description: 'Аренда автомобилей' },
    { name: 'Booking', description: 'Расчёт и бронирование' },
    { name: 'Admin', description: 'Только для администратора' }
  ],
  components: {
    securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } },
    schemas: {
      Error: { type: 'object', properties: { error: { type: 'string', example: 'Неверный email или пароль' } } },
      User: { type: 'object', properties: { id: { type: 'string' }, name: { type: 'string' }, email: { type: 'string' }, role: { type: 'string', enum: ['user', 'admin'] }, provider: { type: 'string', enum: ['local', 'google'] }, verified: { type: 'boolean' } } },
      AuthResult: { type: 'object', properties: { token: { type: 'string' }, user: ref('User') } },
      Location: {
        type: 'object', required: ['name'],
        properties: {
          id: { type: 'string', example: 'song-kul' }, name: { type: 'string', example: 'Сон-Куль' }, region: { type: 'string', example: 'Нарынская обл.' },
          lat: { type: 'number', example: 41.83 }, lng: { type: 'number', example: 75.14 }, price: { type: 'integer', example: 6500, description: 'Цена за человека, сом' },
          days: { type: 'integer', example: 2 }, difficulty, altitude: { type: 'integer', example: 3016 },
          short: { type: 'string' }, description: { type: 'string' }, image: { type: 'string', format: 'uri' }, gallery: { type: 'array', items: { type: 'string' } }
        }
      },
      Tour: {
        type: 'object', required: ['title'],
        properties: {
          id: { type: 'string', example: 'song-kul-yurt' }, title: { type: 'string', example: 'Ночь на Сон-Куле' }, subtitle: { type: 'string' },
          locationIds: { type: 'array', items: { type: 'string' }, example: ['burana', 'song-kul'] }, days: { type: 'integer', example: 4 },
          price: { type: 'integer', example: 29000 }, difficulty, image: { type: 'string' }, description: { type: 'string' },
          includes: { type: 'array', items: { type: 'string' } }, featured: { type: 'boolean' }
        }
      },
      Car: {
        type: 'object', required: ['name'],
        properties: {
          id: { type: 'string', example: 'lc200' }, name: { type: 'string', example: 'Toyota Land Cruiser 200' }, type: { type: 'string' }, seats: { type: 'integer' },
          transmission: { type: 'string' }, fuel: { type: 'string' }, drive: { type: 'string' }, pricePerDay: { type: 'integer', example: 9000 },
          driverPerDay: { type: 'integer', example: 3500 }, driverOnly: { type: 'boolean' }, image: { type: 'string' }, description: { type: 'string' }, features: { type: 'array', items: { type: 'string' } }
        }
      },
      QuoteRequest: {
        type: 'object',
        properties: {
          locationIds: { type: 'array', items: { type: 'string' }, example: ['ala-archa', 'issyk-kul', 'jeti-oguz'] },
          people: { type: 'integer', example: 2 }, carId: { type: 'string', example: 'rav4' }, carDays: { type: 'integer', example: 4 },
          withDriver: { type: 'boolean', example: false }, guide: { type: 'boolean', example: true }
        }
      },
      Quote: { type: 'object', properties: { people: { type: 'integer' }, days: { type: 'integer' }, items: { type: 'array', items: { type: 'object' } }, locationsSum: { type: 'integer' }, car: { type: 'object', nullable: true }, guideSum: { type: 'integer' }, total: { type: 'integer', example: 46000 }, currency: { type: 'string', example: 'KGS' } } },
      BookingRequest: {
        type: 'object', required: ['type'],
        properties: {
          type: { type: 'string', enum: ['tour', 'custom', 'car'], example: 'tour' },
          tourId: { type: 'string', example: 'song-kul-yurt' }, date: { type: 'string', format: 'date', example: '2027-07-10' }, people: { type: 'integer', example: 2 },
          locationIds: { type: 'array', items: { type: 'string' } }, carId: { type: 'string' }, carDays: { type: 'integer' }, withDriver: { type: 'boolean' }, guide: { type: 'boolean' },
          startDate: { type: 'string', format: 'date' }, endDate: { type: 'string', format: 'date' }, phone: { type: 'string', example: '+996 555 123 456' }, comment: { type: 'string' }
        }
      },
      Booking: { type: 'object', properties: { id: { type: 'string' }, type: { type: 'string' }, title: { type: 'string' }, date: { type: 'string' }, people: { type: 'integer' }, total: { type: 'integer' }, status: { type: 'string', enum: ['new', 'confirmed', 'done', 'cancelled'] }, createdAt: { type: 'string' } } }
    }
  },
  paths: {
    '/api/auth/register': {
      post: {
        tags: ['Auth'], summary: 'Регистрация — отправляет 6-значный код на почту',
        requestBody: { required: true, content: json({ type: 'object', required: ['name', 'email', 'password'], properties: { name: { type: 'string', example: 'Айгерим' }, email: { type: 'string', example: 'aigerim@example.com' }, password: { type: 'string', example: 'secret12' } } }) },
        responses: { 201: ok({ type: 'object', properties: { ok: { type: 'boolean' }, email: { type: 'string' }, delivery: { type: 'string', enum: ['smtp', 'ethereal', 'console'] }, previewUrl: { type: 'string', nullable: true } } }, 'Код отправлен'), 400: err, 409: err }
      }
    },
    '/api/auth/verify': { post: { tags: ['Auth'], summary: 'Подтвердить почту кодом из письма', requestBody: { required: true, content: json({ type: 'object', properties: { email: { type: 'string' }, code: { type: 'string', example: '123456' } } }) }, responses: { 200: ok(ref('AuthResult')), 400: err, 429: err } } },
    '/api/auth/resend': { post: { tags: ['Auth'], summary: 'Отправить код ещё раз', requestBody: { required: true, content: json({ type: 'object', properties: { email: { type: 'string' } } }) }, responses: { 200: ok({ type: 'object' }), 404: err } } },
    '/api/auth/login': { post: { tags: ['Auth'], summary: 'Вход по email и паролю', requestBody: { required: true, content: json({ type: 'object', properties: { email: { type: 'string', example: 'admin@alatoo.kg' }, password: { type: 'string', example: 'admin123' } } }) }, responses: { 200: ok(ref('AuthResult')), 401: err, 403: err } } },
    '/api/auth/google': { post: { tags: ['Auth'], summary: 'Вход через Google (ID token из Google Identity Services)', requestBody: { required: true, content: json({ type: 'object', properties: { credential: { type: 'string' } } }) }, responses: { 200: ok(ref('AuthResult')), 401: err, 501: err } } },
    '/api/auth/me': { get: { tags: ['Auth'], summary: 'Текущий пользователь', security: bearer, responses: { 200: ok({ type: 'object', properties: { user: ref('User') } }), 401: err } } },
    '/api/config': { get: { tags: ['Auth'], summary: 'Публичные настройки (Google Client ID)', responses: { 200: ok({ type: 'object' }) } } },

    '/api/tours': { get: { tags: ['Tours'], summary: 'Список туров', parameters: [{ name: 'difficulty', in: 'query', schema: difficulty }], responses: { 200: ok({ type: 'array', items: ref('Tour') }) } } },
    '/api/tours/{id}': { get: { tags: ['Tours'], summary: 'Тур по ID (с локациями)', parameters: idParam('ID тура, например song-kul-yurt'), responses: { 200: ok(ref('Tour')), 404: err } } },
    '/api/locations': { get: { tags: ['Locations'], summary: 'Все локации для карты и конструктора', parameters: [{ name: 'difficulty', in: 'query', schema: difficulty }, { name: 'region', in: 'query', schema: { type: 'string' } }], responses: { 200: ok({ type: 'array', items: ref('Location') }) } } },
    '/api/locations/{id}': { get: { tags: ['Locations'], summary: 'Локация по ID', parameters: idParam('Например issyk-kul'), responses: { 200: ok(ref('Location')), 404: err } } },
    '/api/locations/findByRegion': { get: { tags: ['Locations'], summary: 'Найти локации по области (устарело — используйте ?region=)', deprecated: true, parameters: [{ name: 'region', in: 'query', schema: { type: 'string' } }], responses: { 200: ok({ type: 'array', items: ref('Location') }) } } },
    '/api/cars': { get: { tags: ['Cars'], summary: 'Автопарк', responses: { 200: ok({ type: 'array', items: ref('Car') }) } } },
    '/api/cars/{id}': { get: { tags: ['Cars'], summary: 'Автомобиль по ID', parameters: idParam('Например lc200'), responses: { 200: ok(ref('Car')), 404: err } } },

    '/api/quote': { post: { tags: ['Booking'], summary: 'Посчитать стоимость своего маршрута', requestBody: { required: true, content: json(ref('QuoteRequest')) }, responses: { 200: ok(ref('Quote')) } } },
    '/api/bookings': { post: { tags: ['Booking'], summary: 'Забронировать тур, свой маршрут или авто', security: bearer, requestBody: { required: true, content: json(ref('BookingRequest')) }, responses: { 201: ok(ref('Booking'), 'Создано'), 400: err, 401: err } } },
    '/api/bookings/my': { get: { tags: ['Booking'], summary: 'Мои бронирования', security: bearer, responses: { 200: ok({ type: 'array', items: ref('Booking') }), 401: err } } },
    '/api/bookings/{id}': { delete: { tags: ['Booking'], summary: 'Отменить бронирование', security: bearer, parameters: idParam(), responses: { 200: ok(ref('Booking')), 404: err } } },

    '/api/admin/stats': { get: { tags: ['Admin'], summary: 'Сводка для дашборда', security: bearer, responses: { 200: ok({ type: 'object' }), 403: err } } },
    '/api/admin/bookings': { get: { tags: ['Admin'], summary: 'Все бронирования', security: bearer, responses: { 200: ok({ type: 'array', items: ref('Booking') }) } } },
    '/api/admin/bookings/{id}': {
      patch: { tags: ['Admin'], summary: 'Сменить статус бронирования', security: bearer, parameters: idParam(), requestBody: { required: true, content: json({ type: 'object', properties: { status: { type: 'string', enum: ['new', 'confirmed', 'done', 'cancelled'] } } }) }, responses: { 200: ok(ref('Booking')), 400: err } },
      delete: { tags: ['Admin'], summary: 'Удалить бронирование', security: bearer, parameters: idParam(), responses: { 200: ok({ type: 'object' }) } }
    },
    '/api/admin/users': { get: { tags: ['Admin'], summary: 'Пользователи', security: bearer, responses: { 200: ok({ type: 'array', items: ref('User') }) } } },
    '/api/admin/users/{id}': { patch: { tags: ['Admin'], summary: 'Сменить роль пользователя', security: bearer, parameters: idParam(), requestBody: { content: json({ type: 'object', properties: { role: { type: 'string', enum: ['user', 'admin'] } } }) }, responses: { 200: ok(ref('User')) } } },
    ...crud('tours', 'Tour', 'Admin', 'тур'),
    ...crud('locations', 'Location', 'Admin', 'локация'),
    ...crud('cars', 'Car', 'Admin', 'машина')
  }
};

// Тёмная тема в стиле скриншота: чёрный фон, цветные «пилюли» методов
const swaggerCss = `
@import url('https://fonts.googleapis.com/css2?family=Manrope:wght@400;600;800&family=JetBrains+Mono:wght@400;500&display=swap');
html,body{background:#0d0f14!important}
.swagger-ui,.swagger-ui .info .title,.swagger-ui .info p,.swagger-ui .info li,.swagger-ui .opblock-tag,.swagger-ui table thead tr th,.swagger-ui table thead tr td,.swagger-ui .parameter__name,.swagger-ui .parameter__type,.swagger-ui .response-col_status,.swagger-ui .response-col_links,.swagger-ui .tab li,.swagger-ui .opblock .opblock-section-header h4,.swagger-ui label,.swagger-ui .model-title,.swagger-ui .model,.swagger-ui section.models h4,.swagger-ui .btn,.swagger-ui .opblock-description-wrapper p,.swagger-ui .markdown p,.swagger-ui .renderedMarkdown p,.swagger-ui .scheme-container .schemes>label,.swagger-ui .servers-title,.swagger-ui .opblock-title_normal{color:#e8ecf4!important;font-family:Manrope,system-ui,sans-serif}
.swagger-ui .topbar{background:#07122A;border-bottom:1px solid #1c2a4a;padding:14px 0}
.swagger-ui .topbar .download-url-wrapper{display:none}
.swagger-ui .topbar-wrapper img,.swagger-ui .topbar-wrapper a>*{display:none!important}
.swagger-ui .topbar-wrapper a{white-space:nowrap;display:flex;align-items:center}
.swagger-ui .topbar-wrapper a::before{content:'ALA-TOO  ·  API';font:800 18px Manrope,system-ui,sans-serif;letter-spacing:3px;color:#fff}
.swagger-ui .topbar-wrapper a::after{content:'← на сайт';font:600 13px Manrope,system-ui,sans-serif;color:#8fa6d6;margin-left:24px}
.swagger-ui .info{margin:40px 0 24px}
.swagger-ui .info .title{font-weight:800;font-size:40px}
.swagger-ui .info .title small{background:#2a6bff!important}
.swagger-ui .info a{color:#7fb0ff}
.swagger-ui .scheme-container{background:#0d0f14;box-shadow:none;border-bottom:1px solid #1f2430}
.swagger-ui .opblock-tag{border-bottom:1px solid #1f2430!important;font-weight:800;font-size:22px}
.swagger-ui .opblock-tag small{color:#8a93a6!important}
.swagger-ui .opblock{background:#121418!important;border:0!important;border-bottom:1px solid #23262e!important;border-radius:0!important;box-shadow:none!important;margin:0!important}
.swagger-ui .opblock .opblock-summary{padding:16px 10px;border:0!important;align-items:center}
.swagger-ui .opblock:hover{background:#171a20!important}
.swagger-ui .opblock .opblock-summary-method{min-width:92px;border-radius:8px;font:700 14px Manrope,system-ui,sans-serif;letter-spacing:1px;padding:9px 0;background:transparent!important;border:1.5px solid}
.swagger-ui .opblock.opblock-get .opblock-summary-method{color:#7fb0ff;border-color:#4f86d8;background:#16243c!important}
.swagger-ui .opblock.opblock-post .opblock-summary-method{color:#7ee0a3;border-color:#4fb37a;background:#15301f!important}
.swagger-ui .opblock.opblock-put .opblock-summary-method{color:#f2b65b;border-color:#c98a2e;background:#3a2810!important}
.swagger-ui .opblock.opblock-patch .opblock-summary-method{color:#5fe0d6;border-color:#2fb3a8;background:#0f2f2d!important}
.swagger-ui .opblock.opblock-delete .opblock-summary-method{color:#ff7b7b;border-color:#d44b4b;background:#3a1515!important}
.swagger-ui .opblock .opblock-summary-path,.swagger-ui .opblock .opblock-summary-path a,.swagger-ui .opblock .opblock-summary-path__deprecated{font:500 20px 'JetBrains Mono',monospace!important;color:#f2f4f8!important}
.swagger-ui .opblock .opblock-summary-description{color:#8a93a6!important;font-size:15px}
.swagger-ui .opblock.opblock-deprecated{opacity:1}
.swagger-ui .opblock.opblock-deprecated .opblock-summary-path__deprecated{text-decoration:line-through;color:#8a93a6!important}
.swagger-ui .opblock.opblock-deprecated .opblock-summary-method{color:#7fb0ff;border-color:#4f86d8;background:#16243c!important}
.swagger-ui .opblock .authorization__btn svg,.swagger-ui .opblock-summary-control svg,.swagger-ui .expand-operation svg{fill:#9aa3b5!important}
.swagger-ui .opblock-body,.swagger-ui .opblock .opblock-section-header{background:#0f1115!important;box-shadow:none}
.swagger-ui .opblock-body pre.microlight,.swagger-ui .highlight-code pre,.swagger-ui .model-box{background:#07090c!important;border-radius:10px;color:#cfe1ff}
.swagger-ui input[type=text],.swagger-ui input[type=password],.swagger-ui input[type=search],.swagger-ui input[type=email],.swagger-ui textarea,.swagger-ui select{background:#07090c!important;color:#e8ecf4!important;border:1px solid #2a2f3a!important;border-radius:8px}
.swagger-ui .btn{border-color:#3a4150;border-radius:8px;background:transparent}
.swagger-ui .btn.execute{background:#2a6bff!important;border-color:#2a6bff}
.swagger-ui .btn.authorize{color:#7ee0a3!important;border-color:#4fb37a}
.swagger-ui .btn.authorize svg{fill:#7ee0a3}
.swagger-ui .dialog-ux .modal-ux{background:#14171d;border:1px solid #2a2f3a}
.swagger-ui .dialog-ux .modal-ux-header h3,.swagger-ui .dialog-ux .modal-ux-content p,.swagger-ui .dialog-ux .modal-ux-content h4{color:#e8ecf4}
.swagger-ui section.models{border:1px solid #23262e;background:#0f1115}
.swagger-ui .model-box-control:focus,.swagger-ui .models-control:focus{outline:none}
.swagger-ui .prop-type{color:#7fb0ff}
.swagger-ui .responses-inner h4,.swagger-ui .responses-inner h5,.swagger-ui .response-col_description__inner p{color:#c9d2e3!important}
.swagger-ui .filter .operation-filter-input{border:1px solid #2a2f3a}
.swagger-ui svg.arrow{fill:#9aa3b5}
.swagger-ui .parameter__deprecated,.swagger-ui .opblock-summary .opblock-summary-path__deprecated + *{color:#f2b65b}
`;

module.exports = { spec, swaggerCss };
