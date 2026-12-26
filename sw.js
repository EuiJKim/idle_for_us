// 앱 껍데기를 캐시해 오프라인에서도 열리게 한다. 온라인이면 항상 새 파일을 먼저 받는다.
const CACHE = 'ifu-v858';
const SHELL = [
  './', 'index.html', 'pc.html', 's2.html', 'install.html', 'icons/qr-install.png', 'css/style.css', 'manifest.webmanifest',
  'js/big.js', 'js/data.js', 'js/battle.js', 'js/operator.js', 'js/savecode.js', 'js/art2.js', 'js/headanchor.js', 'js/femhead.js', 'js/fmt.js', 'js/firebase-config.js',
  // v524 새 시즌이 첫 화면 — 코드는 미리 받는다
  'js/s2/battle/damage.js', 'js/s2/battle/ref.js', 'js/s2/battle/room.js', 'js/s2/battle/side.js', 'js/s2/content/dungeon.js', 'js/s2/content/idle.js', 'js/s2/content/offline.js', 'js/s2/core/clock.js', 'js/s2/core/cost.js', 'js/s2/core/expr.js', 'js/s2/core/fixed.js', 'js/s2/core/quest.js', 'js/s2/core/rng.js', 'js/s2/core/roller.js', 'js/s2/core/save.js', 'js/s2/core/stats.js', 'js/s2/game.js', 'js/s2/gear/gacha.js', 'js/s2/gear/gear.js', 'js/s2/grow/collect.js', 'js/s2/grow/realm.js', 'js/s2/hero/hero.js', 'js/s2/online/guild.js', 'js/s2/online/power.js', 'js/s2/online/pvp.js', 'js/s2/online/wboss.js', 'js/s2/tables/chapters.js', 'js/s2/tables/chboss.js', 'js/s2/tables/attend.js', 'js/s2/tables/titles.js', 'js/s2/tables/news.js', 'js/s2/tables/collnames.js', 'js/s2/tables/shop.js', 'js/s2/tables/uiicons.js', 'js/s2/tables/pass.js', 'js/s2/tables/relicfield.js', 'js/s2/tables/bosslore.js', 'js/s2/tables/bounty.js', 'js/s2/tables/matinfo.js', 'js/s2/tables/stdsrc.js', 'js/s2/grow/pulse.js', 'js/s2/core/wish.js', 'js/s2/tables/mail.js', 'js/s2/tables/exchange.js', 'js/s2/tables/traits.js', 'js/s2/tables/fest.js', 'js/s2/tables/char.js', 'js/s2/tables/content.js', 'js/s2/tables/economy.js', 'js/s2/tables/exp.js', 'js/s2/tables/exp_next.js', 'js/s2/tables/gear.js', 'js/s2/tables/gearstat.js', 'js/s2/tables/kit.js', 'js/s2/tables/missions.js', 'js/s2/tables/mobs.js', 'js/s2/tables/online.js', 'js/s2/tables/option.js', 'js/s2/tables/progress.js', 'js/s2/tables/s5.js', 'js/s2/tables/skills.js', 'js/s2/tables/star.js', 'js/s2/tables/std.js', 'js/s2/tables/version.js', 'js/s2/ui/app.js', 'js/s2/ui/advfx.js', 'js/s2/ui/pomove.js', 'js/s2/ui/scene.js', 'js/s2/ui/beast.js', 'js/s2/ui/arm.js', 'js/s2/ui/look.js', 'js/s2/ui/net.js', 'js/s2/ui/sound.js', 'js/s2/ui/stat.js', 'js/s2/ui/capnote.js',
  'icons/icon-192.png', 'icons/apple-touch-icon.png', 
  'js/art.js', 'js/fx.js', 'js/pose.js', 'js/skillfx.js', 'js/skillfx_class.js', 'js/skillfx_majon.js', 'js/world/wdata.js', 'js/world/wmobs.js', 'js/world/wdgn.js', 'js/world/wland.js', 'js/world/wgear.js', 'js/world/wmasters_data.js', 'js/world/wline.js', 'js/world/wimprint.js', 'js/obstacles.js', 'js/jobart.js', 'js/creatures.js', 'js/crbox.js', 'js/mountfx.js', 'js/mergebox.js', 'js/appmode.js', 'js/bossfx.js', 
  'art/ui/frame.png',
  // 무공 빛. 흑백 마스크를 코드에서 물들여 쓴다(v849 긴 변 320~400px WebP — 그리는 크기에 맞춤 · 원래 크기는 옛 게임 목록에).
  'art/s2/fx/w-slash.webp', 'art/s2/fx/w-ring.webp', 'art/s2/fx/w-burst.webp', 'art/s2/fx/w-bolt.webp', 'art/s2/fx/w-aura.webp', 'art/s2/fx/w-field.webp',
  // 사람 그림 조각 — 머리 · 무기. 한 장이라도 빠지면 전부 벡터로 떨어지므로 같이 받아 둔다(도포 22장은 v846부터 쓰일 때만)
  'art/hero/head-bald.png', 'art/hero/head-band.png',
  'art/hero/head-hat.png', 'art/hero/head-hood.png', 'art/hero/head-topknot.png', 'art/hero/head.png',
  'art/hero/wp-axe.png', 'art/hero/wp-claw.png', 'art/hero/wp-dagger.png', 'art/hero/wp-fist.png',
  'art/hero/wp-s0.png', 'art/hero/wp-s1.png', 'art/hero/wp-s2.png', 'art/hero/wp-s3.png',
  'art/hero/wp-s4.png', 'art/hero/wp-s5.png', 'art/hero/wp-saber.png', 'art/hero/wp-spear.png',
  'art/hero/wp-sword.png',
  // 직업 무공 그림 (v134)
  'art/jfx/blood-eye.png',
  'art/jfx/crack.png',
  'art/jfx/cut-fan.jpg',
  'art/jfx/cut-fist.jpg',
  'art/jfx/cut-poison.jpg',
  'art/jfx/cut-ring.jpg',
  'art/jfx/cut-sword.jpg',
  'art/jfx/fist-gold.png',
  'art/jfx/gold-aura.png',
  'art/jfx/gold-bell.png',
  'art/jfx/plum-petal.png',
  'art/jfx/seal-fan.png',
  'art/jfx/seal-fist.png',
  'art/jfx/seal-ring.png',
  'art/jfx/seal-sword.png',
  'art/jfx/soul-orb.png',
  'art/bfx/blood-burst.jpg',
  'art/bfx/dark-orb.jpg',
  'art/bfx/fire-pillar.jpg',
  'art/bfx/ice-burst.jpg',
  'art/bfx/palm-wave.jpg',
  'art/bfx/petal-storm.jpg',
  'art/bfx/slash-gold.jpg',
  'art/bfx/sword-rain.jpg',
  'art/bfx/taiji.jpg',
  'art/bfx/thunder.jpg',
];
// v703 옛 게임(classic.html)에서만 쓰는 그림 — 새 게임만 하는 사람이 25MB를 미리 받지 않게, 옛 게임을 열 때 담는다
// v846 코드 · 도포 그림 · 큰 아이콘도 — 새 게임은 한 번도 부르지 않는데 처음 온 사람마다 4.1MB(줄여 보내기 전 크기)를 더 받았다. 코드를 맨 앞에(오프라인에서 열리는 데 먼저 필요하다)
const CLASSIC = [
  'classic.html',
  'js/clock.js', 'js/chars.js', 'js/vault.js', 'js/ui/common.js', 'js/net.js', 'js/world/wpath.js', 'js/world/wtoday.js', 'js/icons.js',
  'js/ads.js', 'js/world/wgame.js', 'js/world/wquest.js', 'js/world/wcoop.js', 'js/world/wbcoop.js', 'js/world/wshmup.js', 'js/world/wpvp.js', 'js/world/wdan.js',
  'js/world/wwhere.js', 'js/world/wmaster.js', 'js/gacha.js', 'js/wui.js', 'js/wnet.js', 'js/wmain.js', 'js/boot.js', 'js/sfx.js',
  'js/rendermode.js',
  'art/hero/body-black.png', 'art/hero/body-blue.png', 'art/hero/body-brown.png', 'art/hero/body-dark.png', 'art/hero/body-o0.png', 'art/hero/body-o1.png', 'art/hero/body-o2.png', 'art/hero/body-o3.png',
  'art/hero/body-o4.png', 'art/hero/body-o5.png', 'art/hero/body-r0.png', 'art/hero/body-r1.png', 'art/hero/body-r2.png', 'art/hero/body-r3.png', 'art/hero/body-r4.png', 'art/hero/body-r5.png',
  'art/hero/body-r6.png', 'art/hero/body-r7.png', 'art/hero/body-r8.png', 'art/hero/body-r9.png', 'art/hero/body-red.png', 'art/hero/body-white.png',
  'art/ui/gacha-altar.webp', 'art/ui/gacha-seal.webp', 'art/ui/gacha-orb.webp', 'icons/icon-512.png', 'icons/icon-maskable-512.png',
  // v758 새 게임이 안 쓰는 옛 연출 그림
  'art/bfx/fist-quake.jpg', 'art/bfx/ghost-hand.jpg', 'art/bfx/poison-cloud.jpg', 'art/bfx/slash-azure.jpg', 'art/bfx/slash-crimson.jpg', 'art/bfx/sound-ring.jpg', 'art/fx/fx-aura.png', 'art/fx/fx-bolt.png', 'art/fx/fx-burst.png', 'art/fx/fx-field.png', 'art/fx/fx-ring.png', 'art/fx/fx-slash.png', 'art/fx/fx-beam.png', 'art/fx/fx-blink.png', 'art/fx/fx-swirl.png', 'art/jfx/blood-moon.png', 'art/jfx/dagger.png', 'art/jfx/mask.png', 'art/jfx/plum-flower.png', 'art/jfx/poison-cloud.png', 'art/jfx/seal-poison.png', 'art/jfx/serpent-head.png', 'art/jfx/skull.png', 'art/ui/wb-banner.webp', 'art/ui/wb-heaven.webp',
  'art/icon/acc-0.png', 'art/icon/acc-1.png', 'art/icon/acc-2.png', 'art/icon/codex-0.png', 'art/icon/codex-1.png', 'art/icon/codex-2.png',
  'art/icon/dg-0.png', 'art/icon/dg-1.png', 'art/icon/dg-2.png', 'art/icon/dg-3.png', 'art/icon/ego-0.png', 'art/icon/ego-1.png',
  'art/icon/eqarmor-0.png', 'art/icon/eqarmor-1.png', 'art/icon/eqarmor-2.png', 'art/icon/eqarmor-3.png', 'art/icon/eqarmor-4.png', 'art/icon/eqarmor-5.png',
  'art/icon/eqring-0.png', 'art/icon/eqring-1.png', 'art/icon/eqring-2.png', 'art/icon/eqring-3.png', 'art/icon/eqring-4.png', 'art/icon/eqring-5.png',
  'art/icon/eqweapon-0.png', 'art/icon/eqweapon-1.png', 'art/icon/eqweapon-2.png', 'art/icon/eqweapon-3.png', 'art/icon/eqweapon-4.png', 'art/icon/eqweapon-5.png',
  'art/icon/pet-0.png', 'art/icon/pet-1.png', 'art/icon/pet-2.png', 'art/icon/pet-3.png', 'art/icon/pet-4.png', 'art/icon/pet-5.png',
  'art/icon/pet-6.png', 'art/icon/pet-7.png', 'art/icon/relic-0.png', 'art/icon/relic-1.png', 'art/icon/relic-2.png', 'art/icon/relic-3.png',
  'art/icon/relic-4.png', 'art/icon/relic-5.png', 'art/icon/relic-6.png', 'art/icon/relic-7.png', 'art/icon/sp-0.png', 'art/icon/sp-1.png',
  'art/icon/sp-2.png', 'art/icon/sp-3.png', 'art/icon/sp-4.png', 'art/icon/sp-5.png', 'art/icon/up-0.png', 'art/icon/up-1.png',
  'art/icon/up-2.png', 'art/icon/up-3.png', 'art/icon/up-4.png', 'art/icon/up-5.png', 'art/icon/up-8.png', 'art/icon/up-9.png',
  'art/icon/up-10.png', 'art/icon/up-11.png', 'art/icon/up-12.png', 'art/icon/up-13.png', 'art/icon/up-14.png', 'art/icon/up-15.png',
  'art/icon/jskill-0.png', 'art/icon/jskill-1.png', 'art/icon/jskill-2.png', 'art/icon/jskill-3.png', 'art/icon/jskill-4.png', 'art/icon/jskill-5.png',
  'art/icon/jskill-6.png', 'art/icon/jskill-7.png', 'art/icon/jskill-8.png', 'art/icon/jskill-9.png', 'art/icon/jskill-10.png', 'art/icon/jskill-11.png',
  'art/icon/jskill-12.png', 'art/icon/jskill-13.png', 'art/icon/jskill-14.png', 'art/icon/jskill-15.png', 'art/icon/jskill-16.png', 'art/icon/jskill-17.png',
  'art/icon/jskill-18.png', 'art/icon/jskill-19.png', 'art/icon/jskill-20.png', 'art/icon/jskill-21.png', 'art/icon/jskill-22.png', 'art/icon/jskill-23.png',
  'art/icon/skill-0.png', 'art/icon/skill-1.png', 'art/icon/skill-2.png', 'art/icon/skill-3.png', 'art/icon/skill-4.png', 'art/icon/skill-5.png',
  'art/icon/skill-6.png', 'art/icon/skill-7.png', 'art/icon/skill-8.png', 'art/icon/skill-9.png', 'art/icon/skill-10.png', 'art/icon/skill-11.png',
  'art/icon/skill-12.png', 'art/icon/skill-13.png', 'art/icon/up-7.png', 'art/icon/up-6.png', 'art/zone/zone-0.jpg', 'art/zone/zone-1.jpg',
  'art/zone/zone-2.jpg', 'art/zone/zone-3.jpg', 'art/zone/zone-4.jpg', 'art/zone/zone-5.jpg', 'art/zone/zone-6.jpg', 'art/zone/zone-7.jpg',
  'art/zone/zone-8.jpg', 'art/zone/zone-9.jpg', 'art/zone/zone-10.jpg', 'art/zone/zone-11.jpg', 'art/zone/zone-12.jpg', 'art/zone/zone-13.jpg',
  'art/zone/zone-14.jpg', 'art/zone/zone-15.jpg', 'art/zone/zone-16.jpg', 'art/zone/zone-17.jpg', 'art/zone/zone-18.jpg', 'art/zone/zone-19.jpg',
  'art/zone/zone-20.jpg', 'art/zone/zone-21.jpg', 'art/ob/tree.png', 'art/ob/peach.png', 'art/ob/pine.png', 'art/ob/bamboo.png',
  'art/ob/rock.png', 'art/ob/ice.png', 'art/ob/tomb.png', 'art/ob/pillar.png', 'art/ob/brazier.png', 'art/ob/stall.png',
  'art/ob/cliff.png', 'art/ob/crystal.png', 'art/ob/cactus.png', 'art/ob/coral.png', 'art/ob/water.jpg', 'art/ob/lava.jpg',
  'art/prop/bamboo.png', 'art/prop/banner.png', 'art/prop/cliff.png', 'art/prop/dock.png', 'art/prop/dune.png', 'art/prop/grave.png',
  'art/prop/lantern.png', 'art/prop/pavilion.png', 'art/prop/rock.png', 'art/prop/shore.png', 'art/prop/snowpine.png', 'art/prop/temple.png',
  'art/prop/tomb.png', 'art/prop/village.png', 'art/prop/vine.png', 'art/prop/void.png', 'art/cr/ape.png', 'art/cr/azure.png',
  'art/cr/h1.webp', 'art/cr/h2.webp', 'art/cr/h3.webp', 'art/cr/h4.webp', 'art/cr/h5.webp', 'art/cr/h6.webp',
  'art/cr/bat.png', 'art/cr/bear.png', 'art/cr/boar.png', 'art/cr/bscorp.png', 'art/cr/btiger.png', 'art/cr/bwolf.png',
  'art/cr/camel.png', 'art/cr/cloud.png', 'art/cr/crab.png', 'art/cr/crane.webp', 'art/cr/crane_m.webp', 'art/pfx/crane.webp',
  'art/cr/crow.png', 'art/cr/deer.png', 'art/cr/donkey.png', 'art/cr/dragon.webp', 'art/cr/dragon_m.webp', 'art/pfx/dragon.webp',
  'art/cr/eagle.png', 'art/cr/eel.png', 'art/cr/fox.webp', 'art/cr/sleopard.webp', 'art/cr/gcarp.webp', 'art/cr/wdeer.webp',
  'art/cr/ffox.webp', 'art/cr/goat.webp', 'art/cr/raccoon.webp', 'art/cr/owl.webp', 'art/cr/weasel.webp', 'art/cr/sparrow.webp',
  'art/cr/squirrel.webp', 'art/cr/rabbit.webp', 'art/cr/frog.webp', 'art/cr/cat.webp', 'art/cr/chick.webp', 'art/cr/butterfly.webp',
  'art/cr/fox_m.webp', 'art/pfx/fox.webp', 'art/cr/fwolf.png', 'art/cr/gape.png', 'art/cr/gull.png', 'art/cr/haetae.webp',
  'art/cr/haetae_m.webp', 'art/pfx/haetae.webp', 'art/cr/horse.png', 'art/cr/ibear.png', 'art/cr/isnake.png', 'art/cr/ispider.png',
  'art/cr/jackal.png', 'art/cr/ldeer.png', 'art/cr/leopard.png', 'art/cr/monkey.webp', 'art/cr/monkey_m.webp', 'art/pfx/monkey.webp',
  'art/cr/mtiger.png', 'art/cr/mule.png', 'art/cr/ochu.png', 'art/cr/panda.png', 'art/cr/phoenix.webp', 'art/cr/phoenix_m.webp',
  'art/pfx/phoenix.webp', 'art/cr/pspider.png', 'art/cr/python.png', 'art/cr/qilin.webp', 'art/cr/qilin_m.webp', 'art/pfx/qilin.webp',
  'art/cr/redhare.png', 'art/cr/rsnake.png', 'art/cr/rwolf.png', 'art/cr/sape.png', 'art/cr/sbear.png', 'art/cr/scorpion.png',
  'art/cr/sdeer.png', 'art/cr/snake.png', 'art/cr/spider.png', 'art/cr/swolf.png', 'art/cr/tiger.webp', 'art/cr/tiger_m.webp',
  'art/pfx/tiger.webp', 'art/cr/tigerm.png', 'art/cr/turtle.webp', 'art/cr/turtle_m.webp', 'art/pfx/turtle.webp', 'art/cr/vbat.png',
  'art/cr/warhorse.png', 'art/cr/wcrane.png', 'art/cr/white.png', 'art/cr/wolf.png', 'art/cr/yellow.webp', 'art/cr/yellow_m.webp',
  'art/pfx/yellow.webp', 'art/cr/z1.png', 'art/cr/z10.png', 'art/cr/z11.png', 'art/cr/z12.png', 'art/cr/z2.png',
  'art/cr/z3.png', 'art/cr/z4.png', 'art/cr/z5.png', 'art/cr/z6.png', 'art/cr/z7.png', 'art/cr/z8.png',
  'art/cr/z9.png', 'art/icon/auto.png', 'art/icon/dg-exp.png', 'art/icon/dg-gold.png', 'art/icon/dg-mat.png', 'art/icon/dg-raid.png',
  'art/icon/dg-tower.png', 'art/icon/potion.png', 'art/icon/slot-acc.png', 'art/icon/slot-armor.png', 'art/icon/slot-ear.png', 'art/icon/slot-finger.png',
  'art/icon/slot-glove.png', 'art/icon/slot-hat.png', 'art/icon/slot-shoe.png', 'art/icon/slot-weapon.png', 'art/icon/tab-bag.png', 'art/icon/tab-char.png',
  'art/icon/tab-comp.png', 'art/icon/tab-dgn.png', 'art/icon/tab-map.png', 'art/icon/tab-hunt.png', 'art/hero2/face-patch.png', 'art/hero2/face-scar.png',
  'art/hero2/face-veil.png', 'art/hero2/fh-hood.png', 'art/hero2/rider-leg.png', 'art/hero2/f-body-black.png', 'art/hero2/f-body-blue.png', 'art/hero2/f-body-brown.png',
  'art/hero2/f-body-dark.png', 'art/hero2/f-body-o0.png', 'art/hero2/f-body-o1.png', 'art/hero2/f-body-o2.png', 'art/hero2/f-body-o3.png', 'art/hero2/f-body-o4.png',
  'art/hero2/f-body-o5.png', 'art/hero2/f-body-r0.png', 'art/hero2/f-body-r1.png', 'art/hero2/f-body-r2.png', 'art/hero2/f-body-r3.png', 'art/hero2/f-body-r4.png',
  'art/hero2/f-body-r5.png', 'art/hero2/f-body-r6.png', 'art/hero2/f-body-r7.png', 'art/hero2/f-body-r8.png', 'art/hero2/f-body-r9.png', 'art/hero2/f-body-red.png',
  'art/hero2/f-body-white.png', 'art/hero2/fh-bun-black.png', 'art/hero2/fh-bun-blue.png', 'art/hero2/fh-bun-brown.png', 'art/hero2/fh-bun-red.png', 'art/hero2/fh-bun-white.png',
  'art/hero2/fh-long-black.png', 'art/hero2/fh-long-blue.png', 'art/hero2/fh-long-brown.png', 'art/hero2/fh-long-red.png', 'art/hero2/fh-long-white.png', 'art/hero2/fh-pony-black.png',
  'art/hero2/fh-pony-blue.png', 'art/hero2/fh-pony-brown.png', 'art/hero2/fh-pony-red.png', 'art/hero2/fh-pony-white.png', 'art/hero2/fh-short-black.png', 'art/hero2/fh-short-blue.png',
  'art/hero2/fh-short-brown.png', 'art/hero2/fh-short-red.png', 'art/hero2/fh-short-white.png', 'art/hero2/fh-twin-black.png', 'art/hero2/fh-twin-blue.png', 'art/hero2/fh-twin-brown.png',
  'art/hero2/fh-twin-red.png', 'art/hero2/fh-twin-white.png', 'art/hero2/pt-ember.png', 'art/hero2/pt-firefly.png', 'art/hero2/pt-gold.png', 'art/hero2/pt-ink.png',
  'art/hero2/pt-leaf.png', 'art/hero2/pt-petals.png', 'art/hero2/pt-snow.png', 'art/hero2/pt-spark.png', 'art/hero2/ring-bagua.png', 'art/hero2/ring-flame.png',
  'art/hero2/ring-frost.png', 'art/hero2/ring-lotus.png', 'art/hero2/ring-taiji.png', 'art/hero2/ring-awk-geomwang.png', 'art/hero2/ring-awk-jinpaecheon.png', 'art/hero2/ring-awk-baekjagang.png',
  'art/hero2/ring-awk-cheonma.png', 'art/hero2/ring-awk-hwamugi.png', 'art/hero2/ring-awk-magwi.png', 'art/hero2/wp-fan-black.png', 'art/hero2/wp-fan-blue.png', 'art/hero2/wp-fan-crane.png',
  'art/hero2/wp-fan-iron.png', 'art/hero2/wp-fan-red.png', 'art/hero2/wp-fan-white.png', 'art/hero2/wp-fist-gold.png', 'art/hero2/wp-fist-jade.png', 'art/hero2/wp-fist-tiger.png',
  'art/hero2/wp-fist-wrap.png', 'art/hero2/wp-gourd.png', 'art/hero2/wp-needle.png', 'art/hero2/wp-ring-blood.png', 'art/hero2/wp-ring-gold.png', 'art/hero2/wp-ring-jade.png',
  'art/hero2/wp-ring-moon.png', 'art/hero2/wp-ring-shadow.png', 'art/hero2/wp-ring-violet.png', 'art/hero2/wp-sickle.png', 'art/icon/tab-social.png', 'art/icon/tab-town.png',
  'art/icon/w-fan-s0.png', 'art/icon/w-fan-s1.png', 'art/icon/w-fan-s2.png', 'art/icon/w-fan-s3.png', 'art/icon/w-fan-s4.png', 'art/icon/w-fist-s0.png',
  'art/icon/w-fist-s1.png', 'art/icon/w-fist-s2.png', 'art/icon/w-fist-s3.png', 'art/icon/w-fist-s4.png', 'art/icon/w-poison-s0.png', 'art/icon/w-poison-s1.png',
  'art/icon/w-poison-s2.png', 'art/icon/w-poison-s3.png', 'art/icon/w-poison-s4.png', 'art/icon/w-ring-s0.png', 'art/icon/w-ring-s1.png', 'art/icon/w-ring-s2.png',
  'art/icon/w-ring-s3.png', 'art/icon/w-ring-s4.png', 'art/icon/w-sword-s0.png', 'art/icon/w5-fan-s0.png', 'art/icon/w5-fan-s1.png', 'art/icon/w5-fan-s2.png',
  'art/icon/w5-fan-s3.png', 'art/icon/w5-fan-s4.png', 'art/icon/w5-fist-s0.png', 'art/icon/w5-fist-s1.png', 'art/icon/w5-fist-s2.png', 'art/icon/w5-fist-s3.png',
  'art/icon/w5-fist-s4.png', 'art/icon/w5-poison-s0.png', 'art/icon/w5-poison-s1.png', 'art/icon/w5-poison-s2.png', 'art/icon/w5-poison-s3.png', 'art/icon/w5-poison-s4.png',
  'art/icon/w5-ring-s0.png', 'art/icon/w5-ring-s1.png', 'art/icon/w5-ring-s2.png', 'art/icon/w5-ring-s3.png', 'art/icon/w5-ring-s4.png', 'art/icon/w5-sword-s0.png',
  'art/icon/w5-sword-s1.png', 'art/icon/w5-sword-s2.png', 'art/icon/w5-sword-s3.png', 'art/icon/w5-sword-s4.png', 'art/soul/soul-fan.png', 'art/soul/soul-fist.png',
  'art/soul/soul-poison.png', 'art/soul/soul-ring.png', 'art/soul/soul-sword.png', 'art/icon/w-sword-s1.png', 'art/icon/w-sword-s2.png', 'art/icon/w-sword-s3.png',
  'art/icon/w-sword-s4.png', 'art/boss/wb-umawang.png', 'art/boss/wb-gyomawang.png', 'art/boss/wb-bungmawang.png', 'art/boss/wb-satawang.png', 'art/boss/wb-mihuwang.png',
  'art/boss/wb-uyungwang.png', 'art/boss/wb-sonogong.png', 'art/boss/wb-sadae.png', 'art/boss/wb-takap.png', 'art/boss/wb-nata.png', 'art/boss/wb-irang.png',
  'art/boss/wb-seokga.png', 'art/zone/zone-heaven.jpg', 'art/boss/wb-okhwang.png', 'art/boss/king-1.png', 'art/boss/king-10.png', 'art/boss/king-11.png',
  'art/boss/king-12.png', 'art/boss/king-2.png', 'art/boss/king-3.png', 'art/boss/king-4.png', 'art/boss/king-5.png', 'art/boss/king-6.png',
  'art/boss/king-7.png', 'art/boss/king-8.png', 'art/boss/king-9.png', 'art/boss/m-baekjagang.png', 'art/boss/m-baekmanggi.png', 'art/boss/m-bisain.png',
  'art/boss/m-bulpae.png', 'art/boss/m-cheongheo.png', 'art/boss/m-cheonma.png', 'art/boss/m-daechwi.png', 'art/boss/m-dokwang.png', 'art/boss/m-georyeok.png',
  'art/boss/m-geugak.png', 'art/boss/m-goeak.png', 'art/boss/m-guryeong.png', 'art/boss/m-gwangseom.png', 'art/boss/m-hyegong.png', 'art/boss/m-hyeolcheon.png',
  'art/boss/m-ilhwa.png', 'art/boss/m-imsanggon.png', 'art/boss/m-jingwang.png', 'art/boss/m-jinhagun.png', 'art/boss/m-jinpaecheon.png', 'art/boss/m-mabul.png',
  'art/boss/m-namgung.png', 'art/boss/m-seophon.png', 'art/boss/m-yayulhan.png', 'art/boss/m-yeomcheon.png', 'art/boss/zb-0.png', 'art/boss/zb-1.png',
  'art/boss/zb-10.png', 'art/boss/zb-11.png', 'art/boss/zb-12.png', 'art/boss/zb-13.png', 'art/boss/zb-14.png', 'art/boss/zb-15.png',
  'art/boss/zb-16.png', 'art/boss/zb-17.png', 'art/boss/zb-18.png', 'art/boss/zb-19.png', 'art/boss/zb-2.png', 'art/boss/zb-20.png',
  'art/boss/zb-21.png', 'art/boss/zb-3.png', 'art/boss/zb-4.png', 'art/boss/zb-5.png', 'art/boss/zb-6.png', 'art/boss/zb-7.png',
  'art/boss/zb-8.png', 'art/boss/zb-9.png',
];

// 어느 게임도 부르지 않는 코드(시험 · 셈 도구에서만) — 받지 않는다. 배포 시험이 파일마다 여기 이름이 있는지 보므로 적어만 둔다
const SPARE = ['js/s2/core/flags.js', 'js/s2/core/reward.js', 'js/s2/core/unlock.js', 'js/s2/online/rank.js', 'js/s2/sim/econ.js', 'js/s2/sim/progress.js', 'js/s2/sim/s5.js', 'js/s2/sim/std.js']; void SPARE;

// **addAll은 하나라도 실패하면 통째로 실패한다.**
// 그러면 새 워커가 영영 설치되지 않고, 기기는 옛 워커에 붙들린 채로 남는다.
// 배포는 멀쩡한데 기기에만 반영이 안 되는 일이 실제로 그래서 났다.
// 한 장씩 따로 담는다 — 한 장이 빠져도 나머지는 담기고 판은 올라간다.
// v703 그림은 앞 판 칸에 있으면 옮겨 담는다(다시 받지 않음 — 온라인이면 어차피 쓸 때 서버 것을 먼저 본다) · 코드는 늘 새로
const addOne = async (c, u) => { const had = u.startsWith('art/') ? await caches.match(u) : null; return had ? c.put(u, had) : c.add(u); };
// v846 여섯 줄로 나눠 받는다 — 전엔 200여 개를 한꺼번에 불러 느린 망에서 지금 보이는 화면의 그림이 뒤로 밀렸다
const fill = (c, L, n) => { let i = 0; return Promise.allSettled(Array.from({ length: n }, async () => { while (i < L.length) await addOne(c, L[i++]).catch(() => {}); })); };
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE)
    .then((c) => fill(c, SHELL, 6))
    .then(() => self.skipWaiting())
    .catch(() => self.skipWaiting()));   // 캐시를 못 열어도 판은 올린다
});
// 옛 게임 코드 · 그림 — 없는 것만 여덟 줄로
let classicBusy = null;
const classicFill = () => (classicBusy ||= (async () => {
  const c = await caches.open(CACHE), miss = []; for (const u of CLASSIC) if (!(await c.match(u))) miss.push(u);
  await fill(c, miss, 8);
})().catch(() => {}).finally(() => { classicBusy = null; }));
// 앞 판 칸의 그림을 새 칸으로 — 전엔 판이 바뀌면 지워져, 새 게임 그림(art/s2)이 오프라인에서 빠졌다
async function carryArt(olds) {
  const c = await caches.open(CACHE), have = new Set((await c.keys()).map((r) => r.url));
  for (const k of olds) { const o = await caches.open(k); for (const r of await o.keys()) if (r.url.includes('/art/') && !have.has(r.url)) { const res = await o.match(r); if (res) { await c.put(r, res); have.add(r.url); } } }
}

// 화면에서 '지금 받기'를 누르면 기다리던 워커를 바로 올린다
self.addEventListener('message', (e) => {
  if (e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting();
});

// v854 방치 보상이 다 차면 알림 하나 — 설정에서 켠 사람만(js/s2/ui/capnote.js가 마지막으로 본 때를 IndexedDB에 적는다). 서버 없이, 브라우저가 하루 한두 번 깨울 때 셈한다
const noteDb = (fn) => new Promise((ok, no) => {
  const r = indexedDB.open('ifu-note', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onerror = () => no(r.error);
  r.onsuccess = () => { const d = r.result, t = d.transaction('kv', 'readwrite'), q = fn(t.objectStore('kv')); t.oncomplete = () => { d.close(); ok(q.result); }; t.onerror = t.onabort = () => { d.close(); no(t.error); }; };
});
async function capCheck(now = Date.now()) {
  const S = await noteDb((s) => s.get('cap')); if (!S || !S.on || S.told === S.at) return '';   // 한 번 비울 때 한 번만
  const h = Math.floor((now - S.at) / 3600e3); if (h < S.from) return '';
  if ((await self.clients.matchAll({ type: 'window' })).some((c) => c.visibilityState === 'visible')) return '';
  const full = h >= S.cap, title = full ? '방치 보상이 다 찼어요' : `방치 보상 ${h}시간 몫이 쌓였어요`;
  await noteDb((s) => s.put({ ...S, told: S.at }, 'cap'));
  await self.registration.showNotification(title, { body: full ? `${S.cap}시간 몫이 기다려요 — 받으면 다시 쌓여요` : `${S.cap}시간까지 쌓여요`, tag: 'cap', icon: 'icons/icon-192.png', lang: 'ko' });
  return title;
}
self.addEventListener('periodicsync', (e) => { if (e.tag === 'cap') e.waitUntil(capCheck().catch(() => {})); });
self.addEventListener('message', (e) => { if (e.data && e.data.type === 'CAP') e.waitUntil(capCheck().catch(() => {})); });
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((L) => { const w = L.find((x) => !/\/classic\.html/.test(x.url)); return w ? w.focus() : self.clients.openWindow('./'); }).catch(() => {}));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then(async (keys) => { const olds = keys.filter((k) => k !== CACHE); await carryArt(olds).catch(() => {}); await Promise.all(olds.map((k) => caches.delete(k))); })
    .then(() => self.clients.claim())
    .then(() => self.clients.matchAll({ type: 'window' })).then(async (L) => { if (L.some((w) => /\/classic\.html/.test(w.url)) || await caches.match('art/cr/ape.png')) classicFill(); }));   // v846 옛 게임을 연 적 있는 기기(그 그림이 담겨 있다)는 판이 바뀌어도 그 코드를 다시 담는다
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  if (e.request.mode === 'navigate' && url.pathname.endsWith('/classic.html')) e.waitUntil(classicFill());   // v703
  // cache: 'no-cache'를 붙여야 브라우저 HTTP 캐시를 건너뛰고 서버에 물어본다.
  // 안 붙이면 "온라인이면 새 파일"이라고 해놓고도 브라우저가 캐시한 옛 파일을
  // 그대로 돌려줘서, 배포해도 반영이 안 된 것처럼 보인다.
  // navigate 요청은 new Request(e.request, init)이 예외를 내므로 **주소로 새로 만든다**.
  // 전에는 그냥 흘려보냈는데, 그러면 브라우저 HTTP 캐시가 옛 index.html을
  // 돌려줘서 배포해도 기기에는 반영이 안 됐다. 그림도 창 머리의 은자도
  // 배포본에는 있는데 기기에서는 안 보이던 이유다.
  const req = e.request.mode === 'navigate'
    ? new Request(e.request.url, { cache: 'no-cache', credentials: 'same-origin' })
    : new Request(e.request, { cache: 'no-cache' });
  const net =
    fetch(req)
      .then((res) => {
        // v254: 주소 뒤 ?ts=·?v= 를 떼고 한 칸에만 — 전엔 10분마다 sw.js?ts=… 가 새 칸으로 쌓여 캐시가 끝없이 커졌다
        if (res.ok && !url.pathname.endsWith('/sw.js')) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(new Request(url.origin + url.pathname), copy));
        }
        return res;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true }));
  // v758 그림은 0.7초 안에 답이 없으면 담아 둔 것을 먼저 — 느린 통신에서 받아 둔 그림도 매번 기다렸다. 새 그림은 뒤에서 담겨 다음에 뜬다(코드는 판이 섞이지 않게 지금처럼)
  if (!url.pathname.includes('/art/')) { e.respondWith(net); return; }
  e.waitUntil(net.catch(() => {}));
  e.respondWith(Promise.race([net, new Promise((r) => setTimeout(r, 700)).then(() => caches.match(e.request, { ignoreSearch: true })).then((c) => c || net)]));
});
