import 'dotenv/config';
import {
  FulfillmentMethod,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  PrismaClient,
  Role,
} from '@prisma/client';
import { hashPassword } from '../src/utils/password';

const prisma = new PrismaClient();

async function seedUsers(plainPassword: string) {
  const usersData = [
    {
      name: 'Admin Kantin Pusat',
      email: 'admin@kanpus.its.ac.id',
      role: Role.ADMIN,
    },
    {
      name: 'Pengelola Poin Steak',
      email: 'poinsteak@kanpus.its.ac.id',
      role: Role.TENANT,
    },
    {
      name: 'Pengelola Warung Nasi Madura',
      email: 'madura@kanpus.its.ac.id',
      role: Role.TENANT,
    },
    {
      name: 'Pengelola Jus Buah Segar',
      email: 'jusbuah@kanpus.its.ac.id',
      role: Role.TENANT,
    },
    {
      name: 'Pengelola Pipylala',
      email: 'pipylala@kanpus.its.ac.id',
      role: Role.TENANT,
    },
    {
      name: 'Budi Santoso',
      email: 'mahasiswa@its.ac.id',
      role: Role.CUSTOMER,
    },
    {
      name: 'Dr. Siti Aminah',
      email: 'dosen@its.ac.id',
      role: Role.CUSTOMER,
    },
  ];

  const usersByEmail = new Map<string, { id: string; name: string; email: string }>();

  for (const user of usersData) {
    const passwordHash = await hashPassword(plainPassword);
    const upserted = await prisma.user.upsert({
      where: { email: user.email },
      update: {
        name: user.name,
        passwordHash,
        role: user.role,
        isActive: true,
      },
      create: {
        name: user.name,
        email: user.email,
        passwordHash,
        role: user.role,
        isActive: true,
      },
      select: { id: true, name: true, email: true },
    });
    usersByEmail.set(upserted.email, upserted);
  }

  return usersByEmail;
}

async function seedTenants(
  usersByEmail: Map<string, { id: string; name: string; email: string }>
) {
  const tenantsData = [
    {
      ownerEmail: 'poinsteak@kanpus.its.ac.id',
      name: 'Poin Steak',
      boothCode: 'Stand A-01',
      description:
        'Spesialis steak, cordon bleu, dan menu western favorit mahasiswa ITS.',
      isActive: true,
      isOpen: true,
    },
    {
      ownerEmail: 'madura@kanpus.its.ac.id',
      name: 'Warung Nasi Madura',
      boothCode: 'Stand A-04',
      description:
        'Masakan rumahan khas Jawa Timur dan Madura dengan bumbu rempah lengkap.',
      isActive: true,
      isOpen: true,
    },
    {
      ownerEmail: 'jusbuah@kanpus.its.ac.id',
      name: 'Jus Buah Segar',
      boothCode: 'Stand B-02',
      description: 'Aneka jus buah segar pilihan tanpa pemanis buatan.',
      isActive: true,
      isOpen: true,
    },
    {
      ownerEmail: 'pipylala@kanpus.its.ac.id',
      name: 'Pipylala',
      boothCode: 'Stand B-05',
      description: 'Camilan pisang goreng crispy dengan berbagai topping manis.',
      isActive: true,
      isOpen: false, // Closed stall demo for disabled UI state
    },
  ];

  const tenantsByBooth = new Map<string, { id: string; name: string }>();

  for (const tenant of tenantsData) {
    const owner = usersByEmail.get(tenant.ownerEmail);
    if (!owner) {
      throw new Error(`Missing tenant owner for ${tenant.ownerEmail}`);
    }

    const upserted = await prisma.tenant.upsert({
      where: { boothCode: tenant.boothCode },
      update: {
        ownerId: owner.id,
        name: tenant.name,
        description: tenant.description,
        isActive: tenant.isActive,
        isOpen: tenant.isOpen,
      },
      create: {
        ownerId: owner.id,
        name: tenant.name,
        boothCode: tenant.boothCode,
        description: tenant.description,
        imageUrl: null,
        isActive: tenant.isActive,
        isOpen: tenant.isOpen,
      },
      select: { id: true, name: true },
    });

    tenantsByBooth.set(tenant.boothCode, upserted);
  }

  return tenantsByBooth;
}

async function seedCategories() {
  const categoriesData = [
    { name: 'Makanan Berat', slug: 'makanan-berat' },
    { name: 'Minuman', slug: 'minuman' },
    { name: 'Camilan', slug: 'camilan' },
    { name: 'Paket Hemat', slug: 'paket-hemat' },
  ];

  const categoriesBySlug = new Map<string, { id: string; name: string }>();

  for (const cat of categoriesData) {
    const upserted = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: { name: cat.name },
      create: { name: cat.name, slug: cat.slug },
      select: { id: true, name: true },
    });
    categoriesBySlug.set(cat.slug, upserted);
  }

  return categoriesBySlug;
}

async function seedTags() {
  const tagsData = [
    { name: 'Pedas', slug: 'pedas' },
    { name: 'Best Seller', slug: 'best-seller' },
    { name: 'Halal', slug: 'halal' },
    { name: 'Dingin', slug: 'dingin' },
    { name: 'Cepat Saji', slug: 'cepat-saji' },
  ];

  const tagsBySlug = new Map<string, { id: string; name: string }>();

  for (const tag of tagsData) {
    const upserted = await prisma.tag.upsert({
      where: { slug: tag.slug },
      update: { name: tag.name },
      create: { name: tag.name, slug: tag.slug },
      select: { id: true, name: true },
    });
    tagsBySlug.set(tag.slug, upserted);
  }

  return tagsBySlug;
}

async function seedMenuItems(
  tenantsByBooth: Map<string, { id: string; name: string }>,
  categoriesBySlug: Map<string, { id: string; name: string }>,
  tagsBySlug: Map<string, { id: string; name: string }>
) {
  const menuDefinitions = [
    // Stand A-01: Poin Steak
    {
      id: 'menu-poin-cordon-bleu',
      boothCode: 'Stand A-01',
      categorySlug: 'makanan-berat',
      name: 'Chicken Cordon Bleu',
      description: 'Ayam fillet renyah isi daging asap dan keju mozzarella lumer.',
      price: 18000,
      stock: 15,
      isAvailable: true,
      tagSlugs: ['best-seller', 'halal'],
    },
    {
      id: 'menu-poin-chicken-katsu',
      boothCode: 'Stand A-01',
      categorySlug: 'paket-hemat',
      name: 'Chicken Katsu + Nasi',
      description: 'Ayam katsu crispy dengan saus spesial dan nasi hangat.',
      price: 17000,
      stock: 20,
      isAvailable: true,
      tagSlugs: ['halal', 'cepat-saji'],
    },
    {
      id: 'menu-poin-beef-bbq',
      boothCode: 'Stand A-01',
      categorySlug: 'makanan-berat',
      name: 'Beef Patty BBQ',
      description: 'Patty daging sapi panggang dengan saus BBQ dan kentang.',
      price: 20000,
      stock: 1, // Low-stock item for rollback demo
      isAvailable: true,
      tagSlugs: ['halal'],
    },
    // Stand A-04: Warung Nasi Madura
    {
      id: 'menu-madura-nasi-bebek',
      boothCode: 'Stand A-04',
      categorySlug: 'makanan-berat',
      name: 'Nasi Bebek Madura',
      description: 'Bebek goreng bumbu hitam khas Madura lengkap dengan sambal pencit.',
      price: 22000,
      stock: 12,
      isAvailable: true,
      tagSlugs: ['best-seller', 'pedas', 'halal'],
    },
    {
      id: 'menu-madura-paru-babat',
      boothCode: 'Stand A-04',
      categorySlug: 'makanan-berat',
      name: 'Nasi Paru Babat',
      description: 'Nasi hangat dengan paru dan babat goreng bumbu rempah.',
      price: 16000,
      stock: 10,
      isAvailable: true,
      tagSlugs: ['pedas', 'halal'],
    },
    {
      id: 'menu-madura-rawon',
      boothCode: 'Stand A-04',
      categorySlug: 'makanan-berat',
      name: 'Nasi Rawon Daging',
      description: 'Sup daging sapi berkuah kluwek khas Jawa Timur.',
      price: 15000,
      stock: 0, // Out-of-stock / unavailable demo
      isAvailable: false,
      tagSlugs: ['halal'],
    },
    // Stand B-02: Jus Buah Segar
    {
      id: 'menu-jus-jambu',
      boothCode: 'Stand B-02',
      categorySlug: 'minuman',
      name: 'Jus Jambu Merah',
      description: 'Jus jambu merah segar dengan rasa manis alami.',
      price: 10000,
      stock: 25,
      isAvailable: true,
      tagSlugs: ['best-seller', 'dingin', 'cepat-saji'],
    },
    {
      id: 'menu-jus-alpukat',
      boothCode: 'Stand B-02',
      categorySlug: 'minuman',
      name: 'Jus Alpukat Susu Cokelat',
      description: 'Jus alpukat kental dengan topping susu cokelat.',
      price: 12000,
      stock: 18,
      isAvailable: true,
      tagSlugs: ['dingin', 'halal'],
    },
    {
      id: 'menu-jus-mangga',
      boothCode: 'Stand B-02',
      categorySlug: 'minuman',
      name: 'Jus Mangga Harum Manis',
      description: 'Jus mangga segar tanpa bahan pengawet.',
      price: 12000,
      stock: 20,
      isAvailable: true,
      tagSlugs: ['dingin', 'cepat-saji'],
    },
    // Stand B-05: Pipylala (Closed stall)
    {
      id: 'menu-pipy-piscok-keju',
      boothCode: 'Stand B-05',
      categorySlug: 'camilan',
      name: 'Pisang Coklat Keju',
      description: 'Pisang goreng crispy dengan taburan cokelat dan keju parut.',
      price: 15000,
      stock: 12,
      isAvailable: true,
      tagSlugs: ['best-seller', 'halal'],
    },
    {
      id: 'menu-pipy-taro',
      boothCode: 'Stand B-05',
      categorySlug: 'camilan',
      name: 'Pisang Glaze Taro',
      description: 'Pisang goreng crispy dengan balutan glaze taro manis.',
      price: 16000,
      stock: 8,
      isAvailable: true,
      tagSlugs: ['halal'],
    },
    {
      id: 'menu-pipy-ori',
      boothCode: 'Stand B-05',
      categorySlug: 'paket-hemat',
      name: 'Paket Pisang Original',
      description: 'Porsi hemat pisang goreng original hangat.',
      price: 10000,
      stock: 20,
      isAvailable: true,
      tagSlugs: ['halal', 'cepat-saji'],
    },
  ];

  const menuItemsById = new Map<
    string,
    { id: string; tenantId: string; name: string; price: number }
  >();

  for (const item of menuDefinitions) {
    const tenant = tenantsByBooth.get(item.boothCode);
    const category = categoriesBySlug.get(item.categorySlug);
    if (!tenant || !category) {
      throw new Error(`Missing tenant or category for ${item.id}`);
    }

    const upserted = await prisma.menuItem.upsert({
      where: { id: item.id },
      update: {
        tenantId: tenant.id,
        categoryId: category.id,
        name: item.name,
        description: item.description,
        price: item.price,
        stock: item.stock,
        isAvailable: item.isAvailable,
      },
      create: {
        id: item.id,
        tenantId: tenant.id,
        categoryId: category.id,
        name: item.name,
        description: item.description,
        price: item.price,
        stock: item.stock,
        isAvailable: item.isAvailable,
        imageUrl: null,
      },
      select: { id: true, tenantId: true, name: true, price: true },
    });

    const tagLinks = item.tagSlugs
      .map((slug) => tagsBySlug.get(slug)?.id)
      .filter((tagId): tagId is string => Boolean(tagId))
      .map((tagId) => ({
        menuItemId: upserted.id,
        tagId,
      }));

    if (tagLinks.length > 0) {
      await prisma.menuItemTag.createMany({
        data: tagLinks,
        skipDuplicates: true,
      });
    }

    menuItemsById.set(upserted.id, upserted);
  }

  return menuItemsById;
}

async function seedOrders(
  usersByEmail: Map<string, { id: string; name: string; email: string }>,
  tenantsByBooth: Map<string, { id: string; name: string }>,
  menuItemsById: Map<
    string,
    { id: string; tenantId: string; name: string; price: number }
  >
) {
  const customer1 = usersByEmail.get('mahasiswa@its.ac.id');
  const customer2 = usersByEmail.get('dosen@its.ac.id');
  const poinOwner = usersByEmail.get('poinsteak@kanpus.its.ac.id');
  const maduraOwner = usersByEmail.get('madura@kanpus.its.ac.id');
  const jusOwner = usersByEmail.get('jusbuah@kanpus.its.ac.id');

  if (!customer1 || !customer2 || !poinOwner || !maduraOwner || !jusOwner) {
    throw new Error('Missing seeded users for orders');
  }

  const getMenu = (id: string) => {
    const item = menuItemsById.get(id);
    if (!item) {
      throw new Error(`Missing seeded menu item ${id}`);
    }
    return item;
  };

  const getTenant = (boothCode: string) => {
    const tenant = tenantsByBooth.get(boothCode);
    if (!tenant) {
      throw new Error(`Missing seeded tenant ${boothCode}`);
    }
    return tenant;
  };

  const now = Date.now();
  const in15Minutes = new Date(now + 15 * 60 * 1000);
  const tenMinutesAgo = new Date(now - 10 * 60 * 1000);
  const thirtyMinutesAgo = new Date(now - 30 * 60 * 1000);

  const ordersSpec = [
    {
      orderCode: 'ORD-20261210-0001',
      checkoutGroupId: 'grp-demo-0001',
      customerId: customer1.id,
      tenantId: getTenant('Stand A-01').id,
      status: OrderStatus.WAITING_FOR_PAYMENT,
      fulfillmentMethod: FulfillmentMethod.SELF_PICKUP,
      deliveryLocation: null,
      paymentMethod: PaymentMethod.QRIS,
      paymentStatus: PaymentStatus.UNPAID,
      paymentExpiresAt: in15Minutes,
      paidAt: null,
      notes: 'Saus dipisah',
      cancelReason: null,
      rating: null,
      reviewComment: null,
      items: [{ menu: getMenu('menu-poin-cordon-bleu'), quantity: 1, notes: null }],
      logs: [
        {
          actorId: customer1.id,
          fromStatus: null,
          toStatus: OrderStatus.WAITING_FOR_PAYMENT,
          action: 'CHECKOUT_CREATED',
          note: 'Checkout dibuat dengan metode QRIS',
        },
      ],
    },
    {
      orderCode: 'ORD-20261210-0002',
      checkoutGroupId: 'grp-demo-0002',
      customerId: customer1.id,
      tenantId: getTenant('Stand A-01').id,
      status: OrderStatus.PENDING,
      fulfillmentMethod: FulfillmentMethod.SELF_PICKUP,
      deliveryLocation: null,
      paymentMethod: PaymentMethod.QRIS,
      paymentStatus: PaymentStatus.PAID,
      paymentExpiresAt: in15Minutes,
      paidAt: tenMinutesAgo,
      notes: null,
      cancelReason: null,
      rating: null,
      reviewComment: null,
      items: [
        { menu: getMenu('menu-poin-chicken-katsu'), quantity: 1, notes: null },
        { menu: getMenu('menu-poin-beef-bbq'), quantity: 1, notes: 'Matang sempurna' },
      ],
      logs: [
        {
          actorId: customer1.id,
          fromStatus: null,
          toStatus: OrderStatus.WAITING_FOR_PAYMENT,
          action: 'CHECKOUT_CREATED',
          note: 'Pesanan dibuat',
        },
        {
          actorId: customer1.id,
          fromStatus: OrderStatus.WAITING_FOR_PAYMENT,
          toStatus: OrderStatus.PENDING,
          action: 'PAYMENT_CONFIRMED',
          note: 'Simulasi pembayaran QRIS berhasil',
        },
      ],
    },
    {
      orderCode: 'ORD-20261210-0003',
      checkoutGroupId: 'grp-demo-0003',
      customerId: customer2.id,
      tenantId: getTenant('Stand A-04').id,
      status: OrderStatus.PREPARING,
      fulfillmentMethod: FulfillmentMethod.DELIVERY,
      deliveryLocation: 'Gedung Departemen Teknologi Informasi Lt. 2',
      paymentMethod: PaymentMethod.QRIS,
      paymentStatus: PaymentStatus.PAID,
      paymentExpiresAt: null,
      paidAt: thirtyMinutesAgo,
      notes: 'Sambal sedang',
      cancelReason: null,
      rating: null,
      reviewComment: null,
      items: [{ menu: getMenu('menu-madura-nasi-bebek'), quantity: 2, notes: null }],
      logs: [
        {
          actorId: customer2.id,
          fromStatus: null,
          toStatus: OrderStatus.WAITING_FOR_PAYMENT,
          action: 'CHECKOUT_CREATED',
          note: 'Pesanan dibuat',
        },
        {
          actorId: customer2.id,
          fromStatus: OrderStatus.WAITING_FOR_PAYMENT,
          toStatus: OrderStatus.PENDING,
          action: 'PAYMENT_CONFIRMED',
          note: 'Pembayaran QRIS terverifikasi',
        },
        {
          actorId: maduraOwner.id,
          fromStatus: OrderStatus.PENDING,
          toStatus: OrderStatus.PREPARING,
          action: 'TENANT_ACCEPTED',
          note: 'Pesanan diterima dan stok dikurangi',
        },
      ],
    },
    {
      orderCode: 'ORD-20261210-0004',
      checkoutGroupId: null,
      customerId: customer1.id,
      tenantId: getTenant('Stand B-02').id,
      status: OrderStatus.READY_FOR_PICKUP,
      fulfillmentMethod: FulfillmentMethod.SELF_PICKUP,
      deliveryLocation: null,
      paymentMethod: PaymentMethod.CASH,
      paymentStatus: PaymentStatus.PAID,
      paymentExpiresAt: null,
      paidAt: thirtyMinutesAgo,
      notes: 'Es sedikit',
      cancelReason: null,
      rating: null,
      reviewComment: null,
      items: [{ menu: getMenu('menu-jus-jambu'), quantity: 2, notes: null }],
      logs: [
        {
          actorId: customer1.id,
          fromStatus: null,
          toStatus: OrderStatus.WAITING_FOR_PAYMENT,
          action: 'CHECKOUT_CREATED',
          note: 'Pesanan tunai Self Pick-up dibuat',
        },
        {
          actorId: jusOwner.id,
          fromStatus: OrderStatus.WAITING_FOR_PAYMENT,
          toStatus: OrderStatus.PENDING,
          action: 'CASH_CONFIRMED',
          note: 'Pembayaran tunai diterima kasir stan',
        },
        {
          actorId: jusOwner.id,
          fromStatus: OrderStatus.PENDING,
          toStatus: OrderStatus.PREPARING,
          action: 'TENANT_ACCEPTED',
          note: 'Pesanan diterima dan diproses',
        },
        {
          actorId: jusOwner.id,
          fromStatus: OrderStatus.PREPARING,
          toStatus: OrderStatus.READY_FOR_PICKUP,
          action: 'READY_FOR_PICKUP',
          note: 'Pesanan siap diambil di stan',
        },
      ],
    },
    {
      orderCode: 'ORD-20261210-0005',
      checkoutGroupId: 'grp-demo-0005',
      customerId: customer2.id,
      tenantId: getTenant('Stand A-01').id,
      status: OrderStatus.COMPLETED,
      fulfillmentMethod: FulfillmentMethod.SELF_PICKUP,
      deliveryLocation: null,
      paymentMethod: PaymentMethod.QRIS,
      paymentStatus: PaymentStatus.PAID,
      paymentExpiresAt: null,
      paidAt: thirtyMinutesAgo,
      notes: null,
      cancelReason: null,
      rating: 5,
      reviewComment: 'Porsi mantap dan cepat siap!',
      items: [{ menu: getMenu('menu-poin-cordon-bleu'), quantity: 1, notes: null }],
      logs: [
        {
          actorId: customer2.id,
          fromStatus: null,
          toStatus: OrderStatus.WAITING_FOR_PAYMENT,
          action: 'CHECKOUT_CREATED',
          note: 'Pesanan dibuat',
        },
        {
          actorId: customer2.id,
          fromStatus: OrderStatus.WAITING_FOR_PAYMENT,
          toStatus: OrderStatus.PENDING,
          action: 'PAYMENT_CONFIRMED',
          note: 'Pembayaran QRIS terverifikasi',
        },
        {
          actorId: poinOwner.id,
          fromStatus: OrderStatus.PENDING,
          toStatus: OrderStatus.PREPARING,
          action: 'TENANT_ACCEPTED',
          note: 'Pesanan diterima',
        },
        {
          actorId: poinOwner.id,
          fromStatus: OrderStatus.PREPARING,
          toStatus: OrderStatus.READY_FOR_PICKUP,
          action: 'READY_FOR_PICKUP',
          note: 'Pesanan siap diambil',
        },
        {
          actorId: poinOwner.id,
          fromStatus: OrderStatus.READY_FOR_PICKUP,
          toStatus: OrderStatus.COMPLETED,
          action: 'ORDER_COMPLETED',
          note: 'Pesanan selesai diambil pelanggan',
        },
      ],
    },
    {
      orderCode: 'ORD-20261210-0006',
      checkoutGroupId: 'grp-demo-0006',
      customerId: customer1.id,
      tenantId: getTenant('Stand A-04').id,
      status: OrderStatus.CANCELLED,
      fulfillmentMethod: FulfillmentMethod.SELF_PICKUP,
      deliveryLocation: null,
      paymentMethod: PaymentMethod.QRIS,
      paymentStatus: PaymentStatus.REFUNDED,
      paymentExpiresAt: null,
      paidAt: thirtyMinutesAgo,
      notes: null,
      cancelReason: 'Stok bahan habis mendadak',
      rating: null,
      reviewComment: null,
      items: [{ menu: getMenu('menu-madura-rawon'), quantity: 1, notes: null }],
      logs: [
        {
          actorId: customer1.id,
          fromStatus: null,
          toStatus: OrderStatus.WAITING_FOR_PAYMENT,
          action: 'CHECKOUT_CREATED',
          note: 'Pesanan dibuat',
        },
        {
          actorId: customer1.id,
          fromStatus: OrderStatus.WAITING_FOR_PAYMENT,
          toStatus: OrderStatus.PENDING,
          action: 'PAYMENT_CONFIRMED',
          note: 'Pembayaran QRIS terverifikasi',
        },
        {
          actorId: maduraOwner.id,
          fromStatus: OrderStatus.PENDING,
          toStatus: OrderStatus.CANCELLED,
          action: 'TENANT_REJECTED',
          note: 'Ditolak karena stok habis, dana dikembalikan (REFUNDED)',
        },
      ],
    },
  ];

  for (const spec of ordersSpec) {
    const existing = await prisma.order.findUnique({
      where: { orderCode: spec.orderCode },
      select: { id: true },
    });

    if (existing) {
      continue;
    }

    const totalAmount = spec.items.reduce(
      (sum, entry) => sum + entry.menu.price * entry.quantity,
      0
    );

    await prisma.order.create({
      data: {
        orderCode: spec.orderCode,
        checkoutGroupId: spec.checkoutGroupId,
        customerId: spec.customerId,
        tenantId: spec.tenantId,
        status: spec.status,
        fulfillmentMethod: spec.fulfillmentMethod,
        deliveryLocation: spec.deliveryLocation,
        paymentMethod: spec.paymentMethod,
        paymentStatus: spec.paymentStatus,
        paymentExpiresAt: spec.paymentExpiresAt,
        paidAt: spec.paidAt,
        totalAmount,
        notes: spec.notes,
        cancelReason: spec.cancelReason,
        rating: spec.rating,
        reviewComment: spec.reviewComment,
        items: {
          create: spec.items.map((entry) => ({
            menuItemId: entry.menu.id,
            menuItemName: entry.menu.name,
            unitPrice: entry.menu.price,
            quantity: entry.quantity,
            notes: entry.notes,
          })),
        },
        logs: {
          create: spec.logs,
        },
      },
    });
  }
}

async function main(): Promise<void> {
  const usersByEmail = await seedUsers('password123');
  const tenantsByBooth = await seedTenants(usersByEmail);
  const categoriesBySlug = await seedCategories();
  const tagsBySlug = await seedTags();
  const menuItemsById = await seedMenuItems(
    tenantsByBooth,
    categoriesBySlug,
    tagsBySlug
  );
  await seedOrders(usersByEmail, tenantsByBooth, menuItemsById);

  console.log(
    'Seed completed: 7 users, 4 tenants, 4 categories, 5 tags, 12 menu items, and 6 sample orders ready.'
  );
}

main()
  .catch((error: unknown) => {
    console.error('Database seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
