export interface OfficialDownloadMeta {
  url: string;
  version: string;
  size: string;
}

/**
 * Verified official direct binary installer links for all seeded software.
 * Dynamic "latest" endpoints are preferred where provided by the developer.
 */
export const OFFICIAL_DOWNLOADS: Record<string, OfficialDownloadMeta> = {
  // 1. Browsers
  'sw-firefox': {
    url: 'https://download.mozilla.org/?product=firefox-latest-ssl&os=win64&lang=en-US',
    version: '162.0.2',
    size: '92.9 MB',
  },
  'sw-brave': {
    url: 'https://laptop-updates.brave.com/latest/winx64',
    version: 'Latest',
    size: '1.2 MB (installer)',
  },
  'sw-librewolf': {
    url: 'https://dl.librewolf.net/librewolf/162.0.1-1/librewolf-162.0.1-1-windows-x86_64-setup.exe',
    version: '162.0.1-1',
    size: '167.2 MB',
  },
  'sw-tor-browser': {
    url: 'https://dist.torproject.org/torbrowser/16.0.4/tor-browser-windows-x86_64-portable-16.0.4.exe',
    version: '16.0.4',
    size: '120.7 MB',
  },
  'sw-vivaldi': {
    url: 'https://downloads.vivaldi.com/stable/Vivaldi.8.3.4191.64.x64.exe',
    version: '8.3.4191.64',
    size: '152.7 MB',
  },

  // 2. Messaging
  'sw-signal': {
    url: 'https://updates.signal.org/desktop/signal-desktop-win-x64-8.39.3.exe',
    version: '8.39.3',
    size: '137.4 MB',
  },
  'sw-telegram': {
    url: 'https://telegram.org/dl/desktop/win64',
    version: '7.5.3',
    size: '67.3 MB',
  },
  'sw-element': {
    url: 'https://packages.element.io/desktop/install/win32/x64/Element%20Setup.exe',
    version: 'Latest',
    size: '201.8 MB',
  },
  'sw-thunderbird': {
    url: 'https://download.mozilla.org/?product=thunderbird-latest-ssl&os=win64&lang=en-US',
    version: '162.0',
    size: '85.8 MB',
  },

  // 3. Audio & Video
  'sw-vlc': {
    url: 'https://download.videolan.org/pub/videolan/vlc/3.0.24/win64/vlc-3.0.24-win64.exe',
    version: '3.0.24',
    size: '44.1 MB',
  },
  'sw-obs': {
    url: 'https://github.com/obsproject/obs-studio/releases/download/33.0.3/OBS-Studio-33.0.3-Windows-x64-Installer.exe',
    version: '33.0.3',
    size: '184.8 MB',
  },
  'sw-kdenlive': {
    url: 'https://download.kde.org/stable/kdenlive/26.12/windows/kdenlive-26.12.0.exe',
    version: '26.12.0',
    size: '130.7 MB',
  },
  'sw-audacity': {
    url: 'https://github.com/audacity/audacity/releases/download/Audacity-4.0.2/audacity-win-4.0.2-x86_64.msi',
    version: '4.0.2',
    size: '47.5 MB',
  },
  'sw-shotcut': {
    url: 'https://github.com/mltframework/shotcut/releases/download/v26.11.15/shotcut-win64-26.11.15.exe',
    version: '26.11.15',
    size: '136.2 MB',
  },

  // 4. File Transfer
  'sw-localsend': {
    url: 'https://github.com/localsend/localsend/releases/download/v1.19.1/LocalSend-1.19.1-windows-x86-64.exe',
    version: '1.19.1',
    size: '19.0 MB',
  },
  'sw-filezilla': {
    url: 'https://downloads.sourceforge.net/project/portableapps/FileZilla%20Portable/FileZillaPortable_3.72.1.paf.exe',
    version: '3.72.1',
    size: '23.1 MB',
  },
  'sw-qbittorrent': {
    url: 'https://downloads.sourceforge.net/project/qbittorrent/qbittorrent-win32/qbittorrent-5.3.2/qbittorrent_5.3.2_x64_setup.exe',
    version: '5.3.2',
    size: '48.4 MB',
  },
  'sw-syncthing': {
    url: 'https://github.com/syncthing/syncthing/releases/download/v2.2.0/syncthing-windows-amd64-v2.2.0.zip',
    version: '2.2.0',
    size: '13.9 MB',
  },

  // 5. Photos & Design
  'sw-gimp': {
    url: 'https://download.gimp.org/gimp/v3.2/windows/gimp-3.2.8-setup.exe',
    version: '3.2.8',
    size: '177.2 MB',
  },
  'sw-blender': {
    url: 'https://download.blender.org/release/Blender5.3/blender-5.3.0-windows-x64.msi',
    version: '5.3.0',
    size: '365.8 MB',
  },
  'sw-inkscape': {
    url: 'https://inkscape.org/gallery/item/59502/inkscape-1.4.4_2026-05-05_dcaf3e7-x64.signed.exe',
    version: '1.4.4',
    size: '113.0 MB',
  },
  'sw-krita': {
    url: 'https://download.kde.org/stable/krita/5.3.5/krita-x64-5.3.5-setup.exe',
    version: '5.3.5',
    size: '158.0 MB',
  },
  'sw-darktable': {
    url: 'https://github.com/darktable-org/darktable/releases/download/release-5.8.0/darktable-5.8.0-win64.exe',
    version: '5.8.0',
    size: '143.7 MB',
  },

  // 6. Office
  'sw-libreoffice': {
    url: 'https://download.documentfoundation.org/libreoffice/stable/26.8.4/win/x86_64/LibreOffice_26.8.4_Win_x86-64.msi',
    version: '26.8.4',
    size: '358.9 MB',
  },
  'sw-obsidian': {
    url: 'https://github.com/obsidianmd/obsidian-releases/releases/download/v1.16.2/Obsidian-1.16.2.exe',
    version: '1.16.2',
    size: '238.8 MB',
  },
  'sw-sumatrapdf': {
    url: 'https://www.sumatrapdfreader.org/dl/rel/3.6.1/SumatraPDF-3.6.1-64-install.exe',
    version: '3.6.1',
    size: '10.6 MB',
  },
  'sw-onlyoffice': {
    url: 'https://github.com/ONLYOFFICE/DesktopEditors/releases/download/v10.0.0/DesktopEditors_x64.exe',
    version: '10.0.0',
    size: '286.0 MB',
  },

  // 7. Compression
  'sw-7zip': {
    url: 'https://github.com/ip7z/7zip/releases/download/26.06/7z2606-x64.exe',
    version: '26.06',
    size: '1.6 MB',
  },
  'sw-peazip': {
    url: 'https://github.com/peazip/PeaZip/releases/download/11.5.0/peazip-11.5.0.WIN64.exe',
    version: '11.5.0',
    size: '11.1 MB',
  },
  'sw-zarchiver': {
    url: 'https://zdevs.ru/files/za/ZArchiver_1_0_10_arm64-v8a_release.apk',
    version: '1.0.10',
    size: '5.1 MB APK',
  },
  'sw-keka': {
    url: 'https://github.com/aonez/Keka/releases/download/v1.6.8/Keka-1.6.8.dmg',
    version: '1.6.8',
    size: '32.8 MB DMG',
  },

  // 8. Developer Tools
  'sw-vscode': {
    url: 'https://code.visualstudio.com/sha/download?build=stable&os=win32-x64-user',
    version: '1.151.1',
    size: '249.7 MB',
  },
  'sw-git': {
    url: 'https://github.com/git-for-windows/git/releases/download/v2.56.1.windows.2/Git-2.56.1.2-64-bit.exe',
    version: '2.56.1',
    size: '71.8 MB',
  },
  'sw-bruno': {
    url: 'https://github.com/usebruno/bruno/releases/download/v4.4.0/bruno_4.4.0_x64_win.exe',
    version: '4.4.0',
    size: '143.0 MB',
  },
  'sw-dbeaver': {
    url: 'https://dbeaver.io/files/dbeaver-ce-latest-x86_64-setup.exe',
    version: '26.3.1',
    size: '114.3 MB',
  },
  'sw-vscodium': {
    url: 'https://github.com/VSCodium/vscodium/releases/download/1.143.17232/VSCodiumSetup-x64-1.143.17232.exe',
    version: '1.143.17232',
    size: '156.8 MB',
  },

  // 9. System Utilities
  'sw-bitwarden': {
    url: 'https://vault.bitwarden.com/download/?app=desktop&platform=windows',
    version: '2026.11.2',
    size: '0.7 MB (installer)',
  },
  'sw-powertoys': {
    url: 'https://github.com/microsoft/PowerToys/releases/download/v0.103.3551/PowerToysSetup-0.103.3551.0-x64.exe',
    version: '0.103.3551',
    size: '301.1 MB',
  },
  'sw-bleachbit': {
    url: 'https://github.com/bleachbit/bleachbit/releases/download/v6.0.6/BleachBit-6.0.6-setup.exe',
    version: '6.0.6',
    size: '14.4 MB',
  },
  'sw-rufus': {
    url: 'https://github.com/pbatard/rufus/releases/download/v4.16/rufus-4.16.exe',
    version: '4.16',
    size: '1.9 MB',
  },

  // 10. Games
  'sw-0ad': {
    url: 'https://releases.wildfiregames.com/0ad-0.28.0-win64.exe',
    version: '0.28.0',
    size: '1.5 GB',
  },
  'sw-supertuxkart': {
    url: 'https://github.com/supertuxkart/stk-code/releases/download/1.5/SuperTuxKart-1.5-installer-x86_64.exe',
    version: '1.5',
    size: '689.7 MB',
  },
  'sw-wesnoth': {
    url: 'https://downloads.sourceforge.net/project/wesnoth/wesnoth-1.18/wesnoth-1.18.8/wesnoth-1.18.8-win64.exe',
    version: '1.18.8',
    size: '420.5 MB',
  },
  'sw-mindustry': {
    url: 'https://github.com/Anuken/Mindustry/releases/download/v160.9/Mindustry.jar',
    version: 'v160.9',
    size: '84.5 MB JAR',
  },

  // 11. Linux
  'sw-ubuntu': {
    url: 'https://releases.ubuntu.com/24.04/ubuntu-24.04.4-desktop-amd64.iso',
    version: '24.04.4 LTS',
    size: '6.2 GB ISO',
  },
  'sw-linuxmint': {
    url: 'https://mirrors.kernel.org/linuxmint/stable/22.3/linuxmint-22.3-cinnamon-64bit.iso',
    version: '22.3',
    size: '2.9 GB ISO',
  },
  'sw-fedora': {
    url: 'https://download.fedoraproject.org/pub/fedora/linux/releases/45/Workstation/x86_64/iso/Fedora-Workstation-Live-45-1.4.x86_64.iso',
    version: '45',
    size: '2.7 GB ISO',
  },
  'sw-popos': {
    url: 'https://iso.pop-os.org/24.04/amd64/intel/20/pop-os_24.04_amd64_intel_20.iso',
    version: '24.04',
    size: '2.8 GB ISO',
  },
};
