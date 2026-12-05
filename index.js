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
const mediaByMessage = new Map();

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

const keepAliveUrl = process.env.KEEP_ALIVE_URL;
if (keepAliveUrl) {
  setInterval(async () => {
    try {
      await fetch(`${keepAliveUrl.replace(/\/$/, '')}/health`);
    } catch (error) {
      console.error('تعذر فحص بقاء البوت نشطًا:', error.message);
    }
  }, 4 * 60 * 1000);
}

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

async function createCard(targetUser, avatarBuffer, bannerBuffer) {
  const canvas = createCanvas(900, 600);
  const context = canvas.getContext('2d');

  context.fillStyle = '#050608';
  context.fillRect(0, 0, canvas.width, canvas.height);

  const banner = await loadImage(bannerBuffer);
  const avatar = await loadImage(avatarBuffer);

  roundedRect(context, 74, 32, 826, 476, 12);
  context.fillStyle = '#111317';
  context.fill();
  context.strokeStyle = '#292d34';
  context.lineWidth = 3;
  context.stroke();

  roundedRect(context, 104, 64, 766, 414, 10);
  context.fillStyle = '#000000';
  context.fill();

  context.save();
  context.beginPath();
  context.moveTo(114, 64);
  context.lineTo(860, 64);
  context.quadraticCurveTo(870, 64, 870, 74);
  context.lineTo(870, 297);
  context.lineTo(104, 297);
  context.lineTo(104, 74);
  context.quadraticCurveTo(104, 64, 114, 64);
  context.closePath();
  context.clip();
  drawCover(context, banner, 104, 64, 766, 233);

  const bannerShade = context.createLinearGradient(0, 64, 0, 297);
  bannerShade.addColorStop(0, 'rgba(8, 11, 18, 0.02)');
  bannerShade.addColorStop(1, 'rgba(8, 11, 18, 0.28)');
  context.fillStyle = bannerShade;
  context.fillRect(104, 64, 766, 233);
  context.restore();

  context.save();
  context.beginPath();
  context.arc(222, 274, 102, 0, Math.PI * 2);
  context.fillStyle = '#000000';
  context.fill();
  context.clip();
  context.beginPath();
  context.arc(222, 274, 92, 0, Math.PI * 2);
  context.clip();
  drawCover(context, avatar, 130, 182, 184, 184);
  context.restore();

  context.beginPath();
  context.arc(222, 274, 101, 0, Math.PI * 2);
  context.strokeStyle = '#050608';
  context.lineWidth = 12;
  context.stroke();

  context.beginPath();
  context.arc(222, 274, 101, 0, Math.PI * 2);
  context.strokeStyle = '#292d34';
  context.lineWidth = 2;
  context.stroke();

  context.beginPath();
  context.arc(284, 323, 21, 0, Math.PI * 2);
  context.fillStyle = '#050608';
  context.fill();
  context.beginPath();
  context.arc(284, 323, 15, 0, Math.PI * 2);
  context.fillStyle = '#20b34b';
  context.fill();

  roundedRect(context, 690, 338, 150, 44, 12);
  context.fillStyle = '#111319';
  context.fill();

  const badgeCenters = [712, 764, 816];
  for (const x of badgeCenters) {
    context.beginPath();
    context.arc(x, 360, 15, 0, Math.PI * 2);
    context.fillStyle = '#20232b';
    context.fill();
  }

  context.save();
  context.translate(712, 360);
  context.fillStyle = '#ec3c91';
  for (let petal = 0; petal < 8; petal += 1) {
    context.beginPath();
    context.arc(0, -6, 4, 0, Math.PI * 2);
    context.fill();
    context.rotate(Math.PI / 4);
  }
  context.beginPath();
  context.arc(0, 0, 4, 0, Math.PI * 2);
  context.fillStyle = '#ffd25b';
  context.fill();
  context.restore();

  context.beginPath();
  context.moveTo(764, 350);
  context.lineTo(773, 360);
  context.lineTo(764, 370);
  context.lineTo(755, 360);
  context.closePath();
  context.fillStyle = '#ff4ab0';
  context.fill();

  context.beginPath();
  context.arc(812, 360, 7, Math.PI, 0);
  context.arc(819, 360, 5, Math.PI, 0);
  context.lineTo(824, 364);
  context.lineTo(807, 364);
  context.closePath();
  context.fillStyle = '#8ed6ff';
  context.fill();

  context.textAlign = 'left';
  context.textBaseline = 'middle';
  context.fillStyle = '#ffffff';
  context.font = 'bold 36px sans-serif';
  context.fillText(targetUser.globalName || targetUser.username, 135, 399, 680);

  context.fillStyle = '#9aa3b1';
  context.font = '22px sans-serif';
  context.fillText(`${targetUser.username} \u2022 Add pronouns`, 135, 440, 680);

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
  if (interaction.isButton()) {
    if (interaction.customId === 'download_dm') {
      await interaction.deferReply({ ephemeral: true });
      try {
        const originalFiles = [];
        const cachedMedia = mediaByMessage.get(interaction.message.id);
        const ownerId = cachedMedia?.ownerId ||
          interaction.message.interactionMetadata?.user?.id ||
          interaction.message.interaction?.user?.id;
        if (ownerId !== interaction.user.id) {
          await interaction.editReply({
            content: 'هذا الزر خاص بمن طلب البطاقة فقط.'
          });
          return;
        }
        if (!cachedMedia || cachedMedia.files.length !== 2) {
          await interaction.editReply({
            content: 'انتهت صلاحية بيانات الصور. أنشئ البطاقة من جديد ثم اضغط تنزيل.'
          });
          return;
        }

        originalFiles.push(...cachedMedia.files.map((file) =>
          new AttachmentBuilder(file.buffer, { name: file.name })
        ));

        await interaction.user.send({
          content: 'الأفتار والبنر كصورتين منفصلتين:',
          files: originalFiles
        });
        await interaction.editReply({
          content: 'تم إرسال الصور إلى الخاص.'
        });
      } catch (error) {
        console.error('تعذر إرسال الملفات إلى الخاص:', error);
        await interaction.editReply({
          content: 'تعذر إرسال الصور إلى الخاص. تأكد من فتح الرسائل الخاصة، ثم جرّب مجددًا.'
        }).catch(() => {});
      }
      return;
    }

    if (interaction.customId === 'delete_card') {
      await interaction.deferReply({ ephemeral: true });
      if (interaction.message.interactionMetadata?.user?.id !== interaction.user.id &&
          interaction.message.interaction?.user?.id !== interaction.user.id) {
        await interaction.editReply({ content: 'هذا الزر خاص بمن طلب البطاقة فقط.' });
        return;
      }
      await interaction.message.delete().catch(() => {});
      mediaByMessage.delete(interaction.message.id);
      await interaction.deleteReply().catch(() => {});
      return;
    }
  }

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

    const [avatarBuffer, bannerBuffer] = await Promise.all([
      downloadAttachment(avatarAttachment),
      downloadAttachment(bannerAttachment)
    ]);
    const cardBuffer = await createCard(targetUser, avatarBuffer, bannerBuffer);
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
    mediaByMessage.set(message.id, {
      ownerId: interaction.user.id,
      files: [
        { buffer: avatarBuffer, name: `avatar-${avatarAttachment.name}` },
        { buffer: bannerBuffer, name: `banner-${bannerAttachment.name}` }
      ]
    });
    const cacheTimer = setTimeout(() => mediaByMessage.delete(message.id), 15 * 60 * 1000);
    cacheTimer.unref();
    try {
      await interaction.user.send({
        content: 'الأفتار والبنر كصورتين منفصلتين:',
        files: [
          new AttachmentBuilder(avatarBuffer, { name: `avatar-${avatarAttachment.name}` }),
          new AttachmentBuilder(bannerBuffer, { name: `banner-${bannerAttachment.name}` })
        ]
      });
    } catch (error) {
      console.error('تعذر إرسال الأفتار والبنر تلقائيًا إلى الخاص:', error);
      await interaction.followUp({
        content: 'تعذر إرسال الصور إلى الخاص. افتح الرسائل الخاصة، ثم اضغط زر التنزيل لإعادة المحاولة.',
        ephemeral: true
      }).catch((followUpError) => {
        console.error('تعذر إبلاغ المستخدم بفشل إرسال الصور:', followUpError);
      });
      return;
    }

    await interaction.followUp({
      content: 'تم إرسال الأفتار والبنر إلى الخاص كصورتين منفصلتين.',
      ephemeral: true
    }).catch((error) => {
      console.error('تعذر تأكيد إرسال الصور إلى الخاص:', error);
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
