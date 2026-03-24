import { Link, useLocation } from 'react-router-dom';
import {
    LayoutDashboard,
    History,
    Settings,
    Upload,
    Film,
    FolderKanban,
    Wrench,
} from 'lucide-react';
import { useState } from 'react';
import SettingsModal from './SettingsModal';
import UploadModal from './UploadModal';

export default function Navigation() {
    const location = useLocation();
    const [isSettingsOpen, setIsSettingsOpen] = useState(false);
    const [isUploadOpen, setIsUploadOpen] = useState(false);

    const isActive = (paths: readonly string[]) => paths.includes(location.pathname);

    const primaryLinks = [
        {
            to: '/',
            label: '工作台',
            icon: LayoutDashboard,
            activePaths: ['/', '/dashboard-pro'],
        },
        {
            to: '/report-center',
            label: '报告中心',
            icon: FolderKanban,
            activePaths: ['/report-builder', '/report-center'],
        },
        {
            to: '/history',
            label: '历史记录',
            icon: History,
            activePaths: ['/history'],
        },
        {
            to: '/word-clips',
            label: 'Word Clips',
            icon: Film,
            activePaths: ['/word-clips'],
        },
        {
            to: '/tools/diagnostics',
            label: '工具',
            icon: Wrench,
            activePaths: ['/diagnostics', '/tools', '/tools/diagnostics'],
        },
    ] as const;

    return (
        <>
            <nav className="fixed top-4 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-2rem)] max-w-7xl">
                <div className="bg-black/40 backdrop-blur-xl border border-white/10 rounded-2xl px-6 py-3 flex items-center justify-between shadow-2xl">
                    <div className="flex items-center gap-8">
                        {/* Logo */}
                        <Link to="/" className="flex items-center gap-2 group">
                            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center group-hover:rotate-12 transition-transform">
                                <span className="text-background font-black text-xl">S</span>
                            </div>
                            <span className="text-white font-bold tracking-tight text-lg">SpeechMaster</span>
                        </Link>

                        {/* Nav Links */}
                        <div className="hidden md:flex items-center gap-1">
                            {primaryLinks.map((item) => {
                                const Icon = item.icon;
                                return (
                                    <Link
                                        key={item.to}
                                        to={item.to}
                                        className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all ${isActive(item.activePaths)
                                            ? 'bg-primary/10 text-primary border border-primary/20'
                                            : 'text-gray-400 hover:text-white hover:bg-white/5 border border-transparent'
                                            }`}
                                    >
                                        <Icon className="w-4 h-4" />
                                        {item.label}
                                    </Link>
                                );
                            })}
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <button
                            onClick={() => setIsUploadOpen(true)}
                            className="bg-primary text-background px-4 py-2 rounded-xl text-sm font-bold hover:bg-white transition-all flex items-center gap-2"
                        >
                            <Upload className="w-4 h-4" />
                            Analyze
                        </button>

                        <div className="w-px h-6 bg-white/10 mx-1"></div>

                        <button
                            onClick={() => setIsSettingsOpen(true)}
                            className="p-2 text-gray-400 hover:text-white transition-colors"
                        >
                            <Settings className="w-5 h-5" />
                        </button>
                    </div>
                </div>
            </nav>

            <SettingsModal isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} />
            <UploadModal isOpen={isUploadOpen} onClose={() => setIsUploadOpen(false)} />
        </>
    );
}
