"use client"
import "./siderStyle.css"

import { Sora } from 'next/font/google';
import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button, message, Modal, ConfigProvider } from "antd";
import { useTheme } from '../components/ThemeProvider';
import { AppstoreOutlined, ShopFilled, SettingOutlined, LogoutOutlined, ExclamationCircleOutlined, FieldTimeOutlined, BarChartOutlined } from "@ant-design/icons";

const sora = Sora({
    subsets: ['latin'],
    weight: ['100', '200', '300', '400', '500', '600', '700', '800'],
    variable: '--font-sora',
});

export default function Sider() {
    const pathname = usePathname();
    const router = useRouter();
    const { theme } = useTheme();
    const isLight = theme === 'light';


    const isActive = (path: string) => {
        return pathname === path;
    };

    const handleLogout = () => {
        Modal.confirm({
            className: "Modal-Confirm-Logout",
            title: 'Konfirmasi Logout',
            icon: <ExclamationCircleOutlined style={{ color: 'var(--accent-primary)' }} />,
            content: 'Apakah kamu yakin ingin logout?',
            okText: 'Ya, Logout',
            cancelText: 'Batal',
            okButtonProps: {
                style: {
                    backgroundColor: 'var(--accent-primary)',
                    borderColor: 'var(--accent-primary)',
                    color: '#000',
                    fontWeight: 'bold',
                }
            },
            cancelButtonProps: {
                style: {
                    backgroundColor: 'transparent',
                    borderColor: 'var(--border-color)',

                }
            },
            onOk: () => {

                // Hapus data dari localStorage
                localStorage.removeItem('token');
                localStorage.removeItem('user');

                // Kasih tahu ThemeProvider bahwa user sudah logout
                window.dispatchEvent(new Event('auth-change'));

                message.success('Logout berhasil!');
                router.push('/Login');
            },
        });
    };

    return (
        <ConfigProvider
            theme={{
                components: {
                    Modal: {
                        contentBg: isLight ? "#ffffff" : "#141414",
                        headerBg: isLight ? "#ffffff" : "#141414",
                        colorText: isLight ? "#1f2937" : "white",
                        colorIcon: "#3FE56C",
                        colorIconHover: "#3FE56C",
                    },
                },
            }}
        >
            <section className={sora.variable}>
                <div className="All-Dashboard-Section">
                    <div className='Sider-Container'>
                        <div className="All-In-Sider">


                            <div className="Div-Top-Sider">
                                <div className='The-Border-Cirlce-Sider'>
                                    <div className='Header-Circle'></div>
                                </div>
                                <div className="Div-SlatePOS-Sider">
                                    <div className="SlatePOS-Text">Slate <span className="The-Span-text-POS-Sider">POS</span></div>
                                    <div className="Text-terminal">TERMINAl 01</div>
                                </div>
                            </div>


                            <div className="The-in-2-Sider">

                                <div className="All-Div-link-Sider">

                                    <Link href="/Dashboard">
                                        <div className={`Div-Link-Sider ${isActive('/Dashboard') ? 'active' : ''}`}>
                                            <AppstoreOutlined className="the-Link-Icon" />
                                            <div className="The-Link-text">Dashboard</div>
                                        </div>
                                    </Link>

                                    <Link href="/TheMenu">
                                        <div className={`Div-Link-Sider ${isActive('/TheMenu') ? 'active' : ''}`}>
                                            <ShopFilled className="the-Link-Icon" />
                                            <div className="The-Link-text">Manage Menu</div>
                                        </div>
                                    </Link>


                                    <Link href="/History">
                                        <div className={`Div-Link-Sider ${isActive('/History') ? 'active' : ''}`}>
                                            <FieldTimeOutlined className="the-Link-Icon" />
                                            <div className="The-Link-text">History</div>
                                        </div>
                                    </Link>

                                    <Link href="/Setting">
                                        <div className={`Div-Link-Sider ${isActive('/Setting') ? 'active' : ''}`}>
                                            <SettingOutlined className="the-Link-Icon" />
                                            <div className="The-Link-text">Setting</div>
                                        </div>
                                    </Link>


                                    <Link href="/Revenue">
                                        <div className={`Div-Link-Sider ${isActive('/Revenue') ? 'active' : ''}`}>
                                            <BarChartOutlined className="the-Link-Icon" />
                                            <div className="The-Link-text">Statistics</div>
                                        </div>
                                    </Link>



                                    <Button type="text" className="Log-Out-Button" onClick={handleLogout}>
                                        <div className="Div-LogOut">
                                            <LogoutOutlined />
                                            <div>Logout</div>

                                        </div>
                                    </Button>

                                </div>



                            </div>

                        </div>


                    </div>
                </div>
            </section>
        </ConfigProvider>
    );
}