const {
  Client,
  GatewayIntentBits,
  AttachmentBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ComponentType,
  REST,
  Routes,
  SlashCommandBuilder
} = require('discord.js');
const { createCanvas, loadImage } = require('@napi-rs/canvas');
const http = require('http');

const TOKEN = process.env.DISCORD_TOKEN;

if (!TOKEN) {
  console.error('DISCORD_TOKEN غير موجود. استخدم: $env:DISCORD_TOKEN="توكنك"; npm start');
  process.exit(1);
}

const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMembers]
});

const port = Number(process.env.PORT) || 10000;
const healthServer = http.createServer((request, response) => {
  if (request.url === '/health') {
    response.writeHead(200, { 'Content-Type': 'text/plain' });
    response.end('ok');
    return;
  }
  response.writeHead(200, { 'Content-Type': 'text/plain' });
  response.end('avatar-bot');
});
healthServer.listen(port, () => {
  console.log(`سيرفر الصحة يعمل على المنفذ ${port}.`);
});

function drawCover(context, image, x, y, width, height) {
  const scale = Math.max(width / image.width, height / image.height);
  const renderedWidth = image.width * scale;
  const renderedHeight = image.height * scale;
  context.drawImage(
    image,
    x + (width - renderedWidth) / 2,
    y + (height - renderedHeight) / 2,
    renderedWidth,
    renderedHeight
  );
}

function roundedRect(context, x, y, width, height, radius) {
  context.beginPath();
  context.roundRect(x, y, width, height, radius);
}

async function downloadAttachment(attachment) {
  const response = await fetch(attachment.url);
  if (!response.ok) {
    throw new Error(`تعذر تنزيل الملف المرفق: HTTP ${response.status}`);
  }
  return Buffer.from(await response.arrayBuffer());
}

async function createCard(targetUser, avatarAttachment, bannerAttachment) {
  const canvas = createCanvas(900, 600);
  const context = canvas.getContext('2d');

  context.fillStyle = '#08080a';
  context.fillRect(0, 0, canvas.width, canvas.height);

  context.textAlign = 'left';
  context.textBaseline = 'middle';
  context.fillStyle = '#f4f4f5';
  context.font = 'bold 38px sans-serif';
  context.fillText('From:', 48, 52);
  context.fillStyle = '#8b9cff';
  context.fillText(`@${targetUser.username}`, 180, 52, 670);

  const bannerBox = { x: 48, y: 100, width: 804, height: 420, radius: 34 };
  const bannerBuffer = await downloadAttachment(bannerAttachment);
  const banner = await loadImage(bannerBuffer);

  context.save();
  roundedRect(
    context,
    bannerBox.x,
    bannerBox.y,
    bannerBox.width,
    bannerBox.height,
    bannerBox.radius
  );
  context.clip();
  drawCover(
    context,
    banner,
    bannerBox.x,
    bannerBox.y,
    bannerBox.width,
    bannerBox.height
  );
  const shade = context.createLinearGradient(0, bannerBox.y, 0, bannerBox.y + bannerBox.height);
  shade.addColorStop(0, 'rgba(0, 0, 0, 0.08)');
  shade.addColorStop(1, 'rgba(0, 0, 0, 0.42)');
  context.fillStyle = shade;
  context.fillRect(bannerBox.x, bannerBox.y, bannerBox.width, bannerBox.height);
  context.restore();

  const avatarBuffer = await downloadAttachment(avatarAttachment);
  const avatar = await loadImage(avatarBuffer);

  const avatarSize = 210;
  const avatarX = 105;
  const avatarY = 390;

  context.save();
  context.beginPath();
  context.arc(
    avatarX + avatarSize / 2,
    avatarY + avatarSize / 2,
    avatarSize / 2 + 9,
    0,
    Math.PI * 2
  );
  context.fillStyle = '#08080a';
  context.fill();
  context.clip();
  drawCover(context, avatar, avatarX, avatarY, avatarSize, avatarSize);
  context.restore();

  context.fillStyle = '#ffffff';
  context.textAlign = 'left';
  context.font = 'bold 30px sans-serif';
  context.fillText(`@${targetUser.username}`, 345, 494, 470);

  return canvas.toBuffer('image/png');
}

client.once('clientReady', async () => {
  console.log(`البوت شغال باسم: ${client.user.tag}`);

  const commands = [
    new SlashCommandBuilder()
      .setName('media')
      .setDescription('أنشئ بطاقة بصورة أفتار وبنر من اختيارك')
      .addAttachmentOption((option) =>
        option
          .setName('avatar')
          .setDescription('ارفع صورة الأفتار')
          .setRequired(true)
      )
      .addAttachmentOption((option) =>
        option
          .setName('banner')
          .setDescription('ارفع صورة البنر')
          .setRequired(true)
      )
      .addUserOption((option) =>
        option
          .setName('user')
          .setDescription('اختر العضو')
          .setRequired(false)
      )
  ].map((command) => command.toJSON());

  const rest = new REST({ version: '10' }).setToken(TOKEN);
  try {
    await rest.put(Routes.applicationCommands(client.user.id), { body: commands });
    console.log('تم تسجيل أمر /media بنجاح.');
  } catch (error) {
    console.error('خطأ في تسجيل الأوامر:', error);
  }
});

client.on('interactionCreate', async (interaction) => {
  if (!interaction.isChatInputCommand() || interaction.commandName !== 'media') {
    return;
  }

  console.log(`استقبل أمر /media من ${interaction.user.tag}.`);

  try {
    await interaction.deferReply();
    console.log('تم تأكيد أمر /media، جارٍ تجهيز الصور.');
    const targetUser = interaction.options.getUser('user') || interaction.user;
    const avatarAttachment = interaction.options.getAttachment('avatar', true);
    const bannerAttachment = interaction.options.getAttachment('banner', true);

    if (
      (avatarAttachment.contentType && !avatarAttachment.contentType.startsWith('image/')) ||
      (bannerAttachment.contentType && !bannerAttachment.contentType.startsWith('image/'))
    ) {
      await interaction.editReply('ارفع ملفات صور للأفتار والبنر.');
      return;
    }

    const cardBuffer = await createCard(targetUser, avatarAttachment, bannerAttachment);
    const attachment = new AttachmentBuilder(cardBuffer, {
      name: `${targetUser.username}-card.png`
    });

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId('download_dm')
        .setEmoji('⬇️')
        .setStyle(ButtonStyle.Secondary),
      new ButtonBuilder()
        .setCustomId('delete_card')
        .setLabel('حذف')
        .setStyle(ButtonStyle.Danger)
    );

    const message = await interaction.editReply({
      files: [attachment],
      components: [row]
    });

    const collector = message.createMessageComponentCollector({
      componentType: ComponentType.Button
    });

    collector.on('collect', async (buttonInteraction) => {
      if (buttonInteraction.customId === 'download_dm') {
        await buttonInteraction.deferReply({ ephemeral: true });
        try {
          const [avatarBuffer, bannerBuffer] = await Promise.all([
            downloadAttachment(avatarAttachment),
            downloadAttachment(bannerAttachment)
          ]);
          await buttonInteraction.user.send({
            content: 'الأفتار والبنر كصورتين منفصلتين:',
            files: [
              new AttachmentBuilder(avatarBuffer, { name: avatarAttachment.name }),
              new AttachmentBuilder(bannerBuffer, { name: bannerAttachment.name })
            ]
          });
          await buttonInteraction.editReply({
            content: 'تم إرسال الأفتار والبنر إلى الخاص كصورتين منفصلتين.'
          });
        } catch (error) {
          console.error('تعذر إرسال الأفتار والبنر إلى الخاص:', error);
          await buttonInteraction.editReply({
            content: 'تعذر إرسال الصورتين إلى الخاص. تأكد من فتح الرسائل الخاصة، ثم جرّب مجددًا.'
          });
        }
      }

      if (buttonInteraction.customId === 'delete_card') {
        if (buttonInteraction.user.id !== interaction.user.id) {
          await buttonInteraction.reply({
            content: 'هذا الزر خاص بمن طلب البطاقة فقط.',
            ephemeral: true
          });
          return;
        }
        await message.delete().catch(() => {});
      }
    });
  } catch (error) {
    console.error('خطأ في تنفيذ أمر /media:', error);
    if (interaction.deferred || interaction.replied) {
      await interaction.editReply({
        content: 'حدث خطأ أثناء إنشاء البطاقة.'
      }).catch(() => {});
    } else {
      await interaction.reply({
        content: 'حدث خطأ أثناء تنفيذ الأمر.',
        ephemeral: true
      }).catch(() => {});
    }
  }
});

client.on('error', (error) => {
  console.error('خطأ في اتصال Discord:', error);
});

client.on('shardDisconnect', (event, shardId) => {
  console.error(`تم قطع الاتصال بالشارد ${shardId}:`, event);
});

client.on('shardReconnecting', (shardId) => {
  console.log(`جارٍ إعادة الاتصال بالشارد ${shardId}.`);
});

client.login(TOKEN).catch((error) => {
  console.error('تعذر تسجيل الدخول إلى Discord:', error.message);
  process.exit(1);
});
