"use client"
import "./thehHea.css"


import { Modak, Sora } from 'next/font/google';
import { use, useEffect, useState, useMemo } from "react";
import Link from 'next/link';
import { AppstoreOutlined, MenuOutlined, ShopFilled, SearchOutlined, FileAddOutlined, SettingOutlined, UserAddOutlined } from "@ant-design/icons";
import { Divider, Input, Button, Modal, Drawer, Form, ConfigProvider } from "antd";
import Sider from "../Sider/page";


const sora = Sora({
    subsets: ['latin'],
    weight: ['100', '200', '300', '400', '500', '600', '700', '800'],
    variable: '--font-sora',
});


export default function Dashboard() {

    const [activeLink, setActiveLink] = useState("dashboard");
    const [Filter, setFilter] = useState("All");
    const [ModalFilter, setModalFilter] = useState("All")
    const [TheModal, setTheModal] = useState(false)
    const [currentTime, setCurrentTime] = useState(new Date());
    const [username, setUsername] = useState("Guest");
    const [profilePicture, setProfilePicture] = useState<string | null>(null);
    const [searchQuery, setSearchQuery] = useState("");
    const [ShowSider, setShowSider] = useState(false);

    const formatTime = (date: Date) => {
        const hours = date.getHours().toString().padStart(2, '0');
        const minutes = date.getMinutes().toString().padStart(2, '0');
        const seconds = date.getSeconds().toString().padStart(2, '0');
        return `${hours}:${minutes}:${seconds} WIB`;
    };

    useEffect(() => {
        const interval = setInterval(() => {
            setCurrentTime(new Date());
        }, 1000);
        return () => clearInterval(interval);
    }, []);

    useEffect(() => {
        // Ambil data user dari localStorage
        const loadUser = () => {
            const userString = localStorage.getItem('user');
            if (userString) {
                const user = JSON.parse(userString);
                setUsername(user.username || "Guest");
                setProfilePicture(user.picture || null);
            }
        };
        loadUser();

        // Sync username saat auth-change (login / update profil)
        window.addEventListener('auth-change', loadUser);
        return () => window.removeEventListener('auth-change', loadUser);
    }, []);

    useEffect(() => {
        // Sync search query from localStorage
        const storedSearch = localStorage.getItem('headerSearchQuery');
        if (storedSearch !== null) {
            setSearchQuery(storedSearch);
        }

        const handleStorageChange = (e: StorageEvent) => {
            if (e.key === 'headerSearchQuery') {
                setSearchQuery(e.newValue || "");
            }
        };

        window.addEventListener('storage', handleStorageChange);
        return () => window.removeEventListener('storage', handleStorageChange);
    }, []);

    const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = e.target.value;
        setSearchQuery(value);
        localStorage.setItem('headerSearchQuery', value);
        window.dispatchEvent(new Event('headerSearchChange'));
    };

    return (






        <section className={sora.variable}>

            <section className="Header-Section-Dash">
                <div className="Div-Left-Header-Dash">
                    <div className="Div-Header-Circle-Dash">
                        <div className="Header-Circle-Dash"></div>
                        <div className="Header-Text-Dash-Left">SISTEM ONLINE</div>
                    </div>

                    <Input
                        className="Input-Header-Dash"
                        placeholder="Search Menu..."
                        prefix={<SearchOutlined />}
                        value={searchQuery}
                        onChange={handleSearchChange}
                    />
                </div>



                <div className="Div-Right-Header-Dash">

                    <div className="Div-Time-Dash">
                        <div className="Date-Text-Dash">
                            {currentTime.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}
                        </div>
                        <div className="Time-Text-Dash">
                            {formatTime(currentTime)}
                        </div>

                    </div>



                    <div className="Dash-Header-Line"></div>


                    <div style={{ display: "flex", alignItems: "center", gap: "0.8vw" }}>



                        <div>
                            <div>{username}</div>
                            <div className="Active-Text">Active</div>
                        </div>

                        {profilePicture ? (
                            <img
                                src={`http://localhost:5000${profilePicture}`}
                                alt="Profile"
                                className="Header-Profile-Avatar"
                            />
                        ) : (
                            <div className="Header-Profile-Default">
                                <UserAddOutlined style={{ fontSize: "1.2vw", color: "var(--accent-primary)" }} />
                            </div>
                        )}
                    </div>
                </div>



            </section>




            {/* MOBILE VERSION */}


            <section className="The-Mb-Section">


                <div className="Div-left-header-Mb">
                    <MenuOutlined className="The-SideBar-Icon-Mb" onClick={() => setShowSider(true)} />

                    <div className="The-title-Slate-Mb">Slate <span className="The-POS-Span-Mb">POS</span></div>
                </div>


                <div style={{ display: "flex", alignItems: 'center', gap: "2vw" }}>



                    <div className="The-Username-Mb">
                        {username}
                    </div>

                    {profilePicture ? (
                        <img
                            src={`http://localhost:5000${profilePicture}`}
                            alt="Profile"
                            className="Header-Profile-Avatar-Mb"
                        />
                    ) : (
                        <div className="Header-Profile-Default-Mb">
                            <UserAddOutlined style={{ fontSize: "5vw", color: "var(--accent-primary)" }} />
                        </div>
                    )}


                </div>


                <Drawer
                    size={100}
                    open={ShowSider}
                    onClose={() => setShowSider(false)}
                    placement="left"
                    closable={false}
                    width={100}
                    styles={{ body: { padding: 0 } }}
                    destroyOnClose
                >
                    <Sider />
                </Drawer>









            </section>






        </section>











    );
}