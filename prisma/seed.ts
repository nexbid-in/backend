import { prisma } from '../src/infrastructure/database/prisma';
import bcrypt from 'bcrypt';
import crypto from 'crypto';

async function main() {
  const adminEmail = 'admin@nexbid.com';
  
  const existingAdmin = await prisma.user.findUnique({
    where: { email: adminEmail }
  });

  if (existingAdmin) {
    console.log('✅ Admin user already exists!');
  } else {
    const hashedPassword = await bcrypt.hash('Admin@123', 10);

    await prisma.user.create({
      data: {
        id: crypto.randomUUID(),
        email: adminEmail,
        firstName: 'System',
        lastName: 'Admin',
        password: hashedPassword,
        role: 'ADMIN',
      },
    });

    console.log('🎉 Admin user created successfully!');
    console.log('Email: admin@nexbid.com');
    console.log('Password: Admin@123');
  }

  const defaultChannels = [
    {
      slug: 'general',
      name: 'General',
      description: 'Open discussion for NexBid traders, platform questions, and market chatter.',
      type: 'PUBLIC' as const,
      sortOrder: 1,
    },
    {
      slug: 'market-discussion',
      name: 'Market Discussion',
      description: 'Live market commentary on NIFTY, BANKNIFTY, indices, and sector trends.',
      type: 'PUBLIC' as const,
      sortOrder: 2,
    },
    {
      slug: 'trade-ideas',
      name: 'Trade Ideas',
      description: 'Share technical setups, chart screenshots, and symbol analysis with peers.',
      type: 'PUBLIC' as const,
      sortOrder: 3,
    },
    {
      slug: 'announcements',
      name: 'Announcements',
      description: 'Official NexBid platform updates, maintenance notices, and community guidelines.',
      type: 'ANNOUNCEMENT' as const,
      sortOrder: 0,
    },
  ];

  for (const channel of defaultChannels) {
    await prisma.communityChannel.upsert({
      where: { slug: channel.slug },
      update: {},
      create: channel,
    });
  }

  console.log('✅ Default community channels ensured!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
