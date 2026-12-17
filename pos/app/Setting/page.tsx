"use client"
import "./stylesSS.css"
import "../Dashboard/style.css"
import Sider from "../Sider/page"
import Header from "../Header/page"


import { Modak, Sora } from 'next/font/google';
import { use, useEffect, useState } from "react";
import Link from 'next/link';
import { UserAddOutlined, AppstoreOutlined, ShopFilled, LockFilled, AlertOutlined, LockOutlined, SearchOutlined, FileDoneOutlined, FileAddOutlined, SettingOutlined, BulbOutlined, MoonOutlined, ClockCircleOutlined, CheckOutlined, SyncOutlined, UploadOutlined, CameraOutlined } from "@ant-design/icons";
import { Divider, Input, Button, Modal, Form, ConfigProvider, Switch, message } from "antd";
import { useTheme } from "../components/ThemeProvider";
import { saveAlertSettings, testAlertSound, unlockAlertAudio } from "../components/alertSound";


const sora = Sora({
    subsets: ['latin'],
    weight: ['100', '200', '300', '400', '500', '600', '700', '800'],
    variable: '--font-sora',
});


export default function Dashboard() {

    const { theme, setTheme } = useTheme();
    const isLight = theme === "light";
    const [activeLink, setActiveLink] = useState("dashboard");
    const [Filter, setFilter] = useState("All");
    const [ModalFilter, setModalFilter] = useState("All")
    const [TheModal, setTheModal] = useState(false)
    const [currentTime, setCurrentTime] = useState(new Date());
    const [username, setUsername] = useState("Quest")
    const [alarmEnabled, setAlarmEnabled] = useState(true);
    const [alertInterval, setAlertInterval] = useState("15");
    const [currentPassword, setCurrentPassword] = useState("")
    const [newPassword, setNewPassword] = useState("")
    const [savingProfile, setSavingProfile] = useState(false)
    const [updatingPassword, setUpdatingPassword] = useState(false)
    const [formProfileDesktop] = Form.useForm()
    const [formProfileMobile] = Form.useForm()
    const [profilePicture, setProfilePicture] = useState<string | null>(null);
    const [uploadingProfile, setUploadingProfile] = useState(false);

    const getToken = () => {
        const token = localStorage.getItem('token');
        if (!token) {
            message.error('Token tidak ditemukan. Silakan login kembali.');
            return null;
        }
        return token;
    };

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
        const userString = localStorage.getItem('user');
        if (userString) {
            const user = JSON.parse(userString);
            setUsername(user.username || "Guest");
            setProfilePicture(user.picture || null);
            // Isi form username & email dengan data user
            formProfileDesktop.setFieldsValue({
                username: user.username || "",
                email: user.email || "",
            });
            formProfileMobile.setFieldsValue({
                username: user.username || "",
                email: user.email || "",
            });
        }
    }, []);

    // PUT /api/users/profile - update username & email dari form
    const handleSaveProfile = async (values: { username: string; email: string }) => {
        const token = getToken();
        if (!token) return;

        setSavingProfile(true);
        try {
            const response = await fetch('http://localhost:5000/api/users/profile', {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({
                    username: values.username,
                    email: values.email,
                }),
            });

            const data = await response.json();

            if (response.ok) {
                // Update localStorage & state biar Header ikut keganti
                localStorage.setItem('user', JSON.stringify(data.user));
                window.dispatchEvent(new Event('auth-change'));
                setUsername(data.user.username);
                message.success('Profile updated successfully!');
            } else {
                message.error(data.message || 'Failed to update profile');
            }
        } catch (error) {
            console.error('Error:', error);
            message.error('Terjadi kesalahan koneksi ke server');
        } finally {
            setSavingProfile(false);
        }
    };

    // PUT /api/users/password - update password dari form
    const handleUpdatePassword = async () => {
        if (!currentPassword || !newPassword) {
            message.warning('Both the old password and the new password must be entered!');
            return;
        }


        const token = getToken();
        if (!token) return;

        setUpdatingPassword(true);
        try {
            const response = await fetch('http://localhost:5000/api/users/password', {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({
                    current_password: currentPassword,
                    new_password: newPassword,
                }),
            });

            const data = await response.json();

            if (response.ok) {
                message.success('Password successfully updated!');
                setCurrentPassword("");
                setNewPassword("");
            } else {
                message.error(data.message || 'Failed to update password');
            }
        } catch (error) {
            console.error('Error:', error);
            message.error('Terjadi kesalahan koneksi ke server');
        } finally {
            setUpdatingPassword(false);
        }
    };

    // POST /api/users/picture - upload profile picture
    const handleUploadProfile = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const token = getToken();
        if (!token) return;

        setUploadingProfile(true);
        try {
            const formData = new FormData();
            formData.append('picture', file);

            const response = await fetch('http://localhost:5000/api/users/picture', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                },
                body: formData,
            });

            const data = await response.json();

            if (response.ok) {
                // Update localStorage & state biar Header ikut keganti
                localStorage.setItem('user', JSON.stringify(data.user));
                window.dispatchEvent(new Event('auth-change'));
                setProfilePicture(data.user.picture || null);
                message.success('Foto profil berhasil diupload!');
            } else {
                message.error(data.message || 'Gagal mengupload foto profil');
            }
        } catch (error) {
            console.error('Error:', error);
            message.error('Terjadi kesalahan koneksi ke server');
        } finally {
            setUploadingProfile(false);
            e.target.value = '';
        }
    };

    // SAVE ALERT - simpan setelan alert ke localStorage biar Dashboard bisa baca
    const handleSaveAlert = () => {
        const minutes = parseInt(alertInterval);
        if (!alertInterval || isNaN(minutes) || minutes <= 0) {
            message.warning('Interval alert harus diisi dengan menit yang valid!');
            return;
        }

        saveAlertSettings(alarmEnabled, minutes);

        // Unlock akses audio browser (butuh gesture dari klik tombol)
        if (alarmEnabled) {
            unlockAlertAudio();
            // Sound test 1x + stop biar ga loop di halaman setting
            setTimeout(testAlertSound, 50);
        }

        message.success(
            alarmEnabled
                ? `Alert system aktif - alarm bunyi kalau order belum selesai dalam ${minutes} menit!`
                : 'Alert system dimatikan!'
        );
    };

    return (



        <ConfigProvider
            theme={{
                components: {
                    Modal: {
                        contentBg: isLight ? "#ffffff" : "#141414",
                        colorText: isLight ? "#1f2937" : "white",
                    },
                    Form: {
                        labelColor: isLight ? "#1f2937" : "white",
                    },
                    Input: {
                        colorBgContainer: isLight ? "#ffffff" : "#151515",
                        colorText: isLight ? "#1f2937" : "white",
                        colorBorder: isLight ? "#d1d5db" : "#262626",
                        colorTextPlaceholder: isLight ? "#6b7280" : "#6B7280",
                        colorPrimaryHover: "#3FE56C",
                    },
                },
            }}
        >

            <section className={sora.variable}>



                <div className="All-Dashboard-Section Setting-Desktop-Wrap">

                    <Sider />



                    <div className="All-Content-Dash">

                        <Header />




                        <section className="The-Setting-Section">

                            <div className="The-Setting-Container">
                                <div className="All-In-Setting-Container">
                                    <div>
                                        <div className="Title-Setting">OPERATOR ACCOUNT SETTINGS</div>
                                        <div className="Desc-Setting">Update cashier operator account information: username, email address,<br /> and password update</div>
                                        <Divider className="The-Setting-Divider" />
                                    </div>



                                    <div style={{ display: "flex", flexDirection: "column", gap: "2vw" }}>
                                        <div style={{ display: "flex", gap: "2vw" }}>


                                            <div>
                                                <Form
                                                    form={formProfileDesktop}
                                                    className="Form-Email-Username-Setting"
                                                    onFinish={handleSaveProfile}
                                                >
                                                    <div className="Setting-Form-Header">
                                                        <UserAddOutlined className="Setting-Icon-Header" />
                                                        <div>
                                                            <div className="Setting-Title-Header">ACCOUNT INFORMATION</div>
                                                            <div className="Setting-Desc-Header">UPDATE CASHIER USERNAME & EMAIL</div>
                                                        </div>
                                                    </div>

                                                    <Divider className="Setting-Inner-Divider" />

                                                    <div className="Setting-Form-Field">
                                                        <div className="Setting-Label">Username</div>
                                                        <Form.Item
                                                            name="username"
                                                            rules={[{ required: true, message: 'Please input your username!' }]}
                                                        >
                                                            <Input
                                                                className="The-setting-Input"
                                                                placeholder="Enter your username"
                                                                prefix={<UserAddOutlined style={{ color: "#849584" }} />}
                                                            />
                                                        </Form.Item>
                                                    </div>

                                                    <div className="Setting-Form-Field">
                                                        <div className="Setting-Label">Email</div>
                                                        <Form.Item
                                                            name="email"
                                                            rules={[
                                                                { required: true, message: 'Please input your email!' },
                                                                { type: 'email', message: 'Please enter a valid email!' }
                                                            ]}
                                                        >
                                                            <Input
                                                                className="The-setting-Input"
                                                                placeholder="example@gmail.com"
                                                                type="email"
                                                                prefix={<span style={{ color: "#849584" }}>@</span>}
                                                            />
                                                        </Form.Item>
                                                    </div>

                                                    <div className="Setting-Button-Container">
                                                        <Button htmlType="submit" loading={savingProfile} className="Setting-Save-Button">
                                                            <FileDoneOutlined style={{ fontSize: "1.5vw" }} /> SAVE PROFILE
                                                        </Button>
                                                    </div>
                                                </Form>
                                            </div>



                                            <div>
                                                <Form className="Form-Password-Setting-Password" onFinish={handleUpdatePassword}>

                                                    <div className="Setting-Form-Header">
                                                        <LockOutlined className="Setting-Icon-Header" />

                                                        <div>
                                                            <div className="Setting-Title-Header">SECURITY & PASSWORD</div>
                                                            <div className="Setting-Desc-Header">AUTHENTICATION & ACCESS PROTECTION</div>
                                                        </div>
                                                    </div>

                                                    <Divider className="Setting-Inner-Divider" />

                                                    <Form.Item>

                                                        <div style={{ display: "flex", flexDirection: "column", gap: "0.7vw" }}>

                                                            <div>
                                                                <div className="Setting-Label">Current Password</div>
                                                                <Input.Password
                                                                    className="The-setting-Input"
                                                                    value={currentPassword}
                                                                    placeholder="Enter your current password"
                                                                    onChange={(e) => setCurrentPassword(e.target.value)}
                                                                // visibilityToggle={{ visible: visible, onVisibleChange: setVisible }}
                                                                />
                                                            </div>



                                                            <div >
                                                                <div className="Setting-Label">New Password</div>
                                                                <Input.Password
                                                                    className="The-setting-Input"
                                                                    value={newPassword}
                                                                    placeholder="Enter your new password"
                                                                    onChange={(e) => setNewPassword(e.target.value)}
                                                                // visibilityToggle={{ visible: visible, onVisibleChange: setVisible }}
                                                                />
                                                            </div>

                                                        </div>



                                                        <div style={{ display: "flex", justifyContent: "center", marginTop: "3.5vw" }}>
                                                            <Button htmlType="submit" loading={updatingPassword} className="Setting-Save-Button-Password">
                                                                <LockFilled style={{ fontSize: "1.5vw" }} />
                                                                UPDATE PASSWORD
                                                            </Button>
                                                        </div>
                                                    </Form.Item>

                                                </Form>
                                            </div>


                                        </div>

                                        <div className="The-Div-Theme-Profile">





                                            {/* CARD BUAT GANTI PROFILE PICTURE */}
                                            <div className="The-Profile-Card">
                                                <div className="Setting-Form-Header">
                                                    <CameraOutlined className="Setting-Icon-Header" />
                                                    <div>
                                                        <div className="Setting-Title-Header">PROFILE PICTURE</div>
                                                        <div className="Setting-Desc-Header">CHANGE PROFILE PICTURE OPERATOR</div>
                                                    </div>
                                                </div>

                                                <Divider className="Setting-Inner-Divider" />

                                                <div className="Profile-Card-Content">
                                                    <div className="Profile-Avatar-Wrap">
                                                        {profilePicture ? (
                                                            <img
                                                                src={`http://localhost:5000${profilePicture}`}
                                                                alt="Profile"
                                                                className="Profile-Avatar"
                                                            />
                                                        ) : (
                                                            <div className="Profile-Avatar-Default">
                                                                <UserAddOutlined className="Profile-Default-Icon" />
                                                            </div>
                                                        )}
                                                        <label className="Profile-Upload-Label">
                                                            <UploadOutlined />
                                                            <input
                                                                type="file"
                                                                accept="image/jpeg,image/png,image/webp,image/gif"
                                                                onChange={handleUploadProfile}
                                                                style={{ display: "none" }}
                                                            />
                                                            {uploadingProfile ? "Upload..." : "Upload Picture"}
                                                        </label>
                                                    </div>
                                                    <div className="Profile-Info">
                                                        <div className="Profile-Format-Text">
                                                            Format PNG, JPG, atau WebP (Maks. 2MB)
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>




                                            <div className="Theme-Setting-Card">
                                                <div className="Setting-Form-Header">
                                                    {theme === "dark" ? <MoonOutlined className="Setting-Icon-Header" /> : <BulbOutlined className="Setting-Icon-Header" />}
                                                    <div>
                                                        <div className="Setting-Title-Header">APPEARANCE</div>
                                                        <div className="Setting-Desc-Header">CUSTOMIZE THEME PREFERENCE</div>
                                                    </div>
                                                </div>

                                                <Divider className="Setting-Inner-Divider" />

                                                <div className="Theme-Setting-Content">
                                                    <div>
                                                        <div className="Setting-Label" style={{ marginBottom: "0.3vw" }}>Theme Mode</div>
                                                        <div style={{ color: "var(--text-muted)", fontSize: "0.9vw" }}>
                                                            Switch between Dark and Light mode for the entire application
                                                        </div>
                                                    </div>
                                                    <div style={{ display: "flex", alignItems: "center", gap: "1vw" }}>
                                                        <span style={{ color: theme === "dark" ? "var(--accent-primary)" : "var(--text-muted)", fontSize: "1vw" }}>Dark</span>
                                                        <Switch
                                                            checked={theme === "light"}
                                                            onChange={(checked) => setTheme(checked ? "light" : "dark")}
                                                            style={{
                                                                backgroundColor: theme === "light" ? "var(--accent-primary)" : "var(--border-color)"
                                                            }}
                                                        />
                                                        <span style={{ color: theme === "light" ? "var(--accent-primary)" : "var(--text-muted)", fontSize: "1vw" }}>Light</span>
                                                    </div>
                                                </div>
                                            </div>





                                        </div>



                                        <div className="Div-Box-Alert-Setting">

                                            <div className="Div-Top-Alert-Setting">
                                                <AlertOutlined className="Alert-Icon-top-Setting" />
                                                <div>
                                                    <div className="Title-Text-Alert-Setting">ALERT SYSTEM</div>
                                                    <div className="Desc-Text-Alert-Setting">CASHIER TRANSACTION ALARM & REMINDER CONFIGURATION</div>
                                                </div>

                                                <div className={alarmEnabled ? "Alert-Status-Setting" : "Alert-Status-Setting off"}>
                                                    STATUS: <span>{alarmEnabled ? "ACTIVE" : "NON-ACTIVE"}</span>
                                                </div>

                                            </div>


                                            <Divider className="Divider-Alert-setting" />


                                            <div className="Alert-Body-Setting">

                                                <div className="Alert-Toggle-Row-Setting">
                                                    <ClockCircleOutlined className="Alert-Toggle-Icon-Setting" />
                                                    <div className="Alert-Toggle-Text-Setting">
                                                        <div className="Alert-Toggle-Title-Setting">ACTIVATE PERIODIC ALARM</div>
                                                        <div className="Alert-Toggle-Desc-Setting">Provides visual & audio reminders when the transaction time limit is reached</div>
                                                    </div>
                                                    <div className="Alert-Toggle-Right-Setting">
                                                        <span className={alarmEnabled ? "Alert-Toggle-Status-Setting" : "Alert-Toggle-Status-Setting off"}>
                                                            {alarmEnabled ? "ACTIVE" : "NON-ACTIVE"}
                                                        </span>
                                                        <Switch
                                                            checked={alarmEnabled}
                                                            onChange={(checked) => setAlarmEnabled(checked)}
                                                            style={{
                                                                backgroundColor: alarmEnabled ? "var(--accent-primary)" : "var(--border-color)"
                                                            }}
                                                        />
                                                    </div>
                                                </div>

                                                <div className="Alert-Field-Label-Setting">ALERT TIME INTERVAL (MINUTES)</div>

                                                <Input
                                                    className="Alert-Interval-Input-Setting"
                                                    value={alertInterval}
                                                    inputMode="numeric"
                                                    onChange={(e) => setAlertInterval(e.target.value.replace(/[^0-9]/g, ""))}
                                                    prefix={<ClockCircleOutlined className="Alert-Interval-Prefix-Setting" />}
                                                    suffix={
                                                        <div className="Alert-Interval-Suffix-Setting">
                                                            <div>MINUTE</div>
                                                            <div>PERIODIC</div>
                                                        </div>
                                                    }
                                                />

                                                <div className="Alert-Interval-Desc-Setting">An alert will sound at the POS terminal automatically, according to a specified minute-interval cycle.</div>

                                                <div className="Alert-Field-Label-Setting">QUICK SELECTION (MINUTE PRESETS):</div>

                                                <div className="Alert-Preset-Row-Setting">
                                                    {[5, 15, 30, 60].map((minute) => (
                                                        <Button
                                                            key={minute}
                                                            onClick={() => setAlertInterval(String(minute))}
                                                            className={`Alert-Preset-Button-Setting ${alertInterval === String(minute) ? "active" : ""}`}
                                                        >
                                                            {minute} MNT
                                                        </Button>
                                                    ))}
                                                </div>

                                                <div className="Alert-Footer-Setting">
                                                    <div className="Alert-Footer-Left-Setting">
                                                        <SyncOutlined className="Alert-Sync-Icon-Setting" />
                                                        <span>AUTO-SYNC</span>
                                                    </div>

                                                    <Button className="Alert-Save-Button-Setting" onClick={handleSaveAlert}>
                                                        <CheckOutlined /> SAVE ALERT
                                                    </Button>
                                                </div>

                                            </div>


                                        </div>


                                    </div>


                                </div>
                            </div>
                        </section>



                    </div>


                </div>




                {/* MOBILE VERSION */}


                <section className={sora.variable}>

                    <section className="The-Section-Setting-Mb">

                        <Header />

                        <div className="The-Container-Setting-Mb">

                            <div className="All-In-Container-Setting-Mb">


                                <div className="The-Div-Top-Text-Setting-Mb">

                                    <div className="The-Top-Title-Mb">OPERATOR ACCOUNT SETTINGS</div>
                                    <div className="The-Top-Desc-Mb">Update cashier operator account information: username, email address,
                                        and password update
                                    </div>

                                </div>


                                <div className="The-Divider-Setting-Mb" />






                                <div className="All-Card-Setting-Mb">

                                    {/* ACCOUNT INFORMATION */}
                                    <div>
                                        <Form
                                            form={formProfileMobile}
                                            className="Form-Email-Username-Setting-Mb"
                                            onFinish={handleSaveProfile}
                                        >
                                            <div className="Setting-Form-Header-Mb">
                                                <UserAddOutlined className="Setting-Icon-Header-Mb" />
                                                <div>
                                                    <div className="Setting-Title-Header-Mb">ACCOUNT INFORMATION</div>
                                                    <div className="Setting-Desc-Header-Mb">UPDATE CASHIER USERNAME & EMAIL</div>
                                                </div>
                                            </div>

                                            <Divider className="Setting-Inner-Divider-Mb" />

                                            <div className="Setting-Form-Field-Mb">
                                                <div className="Setting-Label-Mb">Username</div>
                                                <Form.Item
                                                    name="username"
                                                    rules={[{ required: true, message: 'Please input your username!' }]}
                                                >
                                                    <Input
                                                        className="The-setting-Input-Mb"
                                                        placeholder="Enter your username"
                                                        prefix={<UserAddOutlined style={{ color: "#849584" }} />}
                                                    />
                                                </Form.Item>
                                            </div>

                                            <div className="Setting-Form-Field-Mb">
                                                <div className="Setting-Label-Mb">Email</div>
                                                <Form.Item
                                                    name="email"
                                                    rules={[
                                                        { required: true, message: 'Please input your email!' },
                                                        { type: 'email', message: 'Please enter a valid email!' }
                                                    ]}
                                                >
                                                    <Input
                                                        className="The-setting-Input-Mb"
                                                        placeholder="example@gmail.com"
                                                        type="email"
                                                        prefix={<span style={{ color: "#849584" }}>@</span>}
                                                    />
                                                </Form.Item>
                                            </div>

                                            <div className="Setting-Button-Container-Mb">
                                                <Button htmlType="submit" loading={savingProfile} className="Setting-Save-Button-Mb">
                                                    <FileDoneOutlined className="The-Icon-Button-Setting-Mb" /> SAVE PROFILE
                                                </Button>
                                            </div>
                                        </Form>
                                    </div>


                                    {/* SECURITY & PASSWORD */}
                                    <div>
                                        <Form className="Form-Password-Setting-Password-Mb" onFinish={handleUpdatePassword}>

                                            <div className="Setting-Form-Header-Mb">
                                                <LockOutlined className="Setting-Icon-Header-Mb" />
                                                <div>
                                                    <div className="Setting-Title-Header-Mb">SECURITY & PASSWORD</div>
                                                    <div className="Setting-Desc-Header-Mb">AUTHENTICATION & ACCESS PROTECTION</div>
                                                </div>
                                            </div>

                                            <Divider className="Setting-Inner-Divider-Mb" />

                                            <Form.Item>
                                                <div className="The-Password-Field-Wrap-Mb">

                                                    <div>
                                                        <div className="Setting-Label-Mb">Current Password</div>
                                                        <Input.Password
                                                            className="The-setting-Input-Mb"
                                                            value={currentPassword}
                                                            placeholder="Enter your current password"
                                                            onChange={(e) => setCurrentPassword(e.target.value)}
                                                        />
                                                    </div>

                                                    <div>
                                                        <div className="Setting-Label-Mb">New Password</div>
                                                        <Input.Password
                                                            className="The-setting-Input-Mb"
                                                            value={newPassword}
                                                            placeholder="Enter your new password"
                                                            onChange={(e) => setNewPassword(e.target.value)}
                                                        />
                                                    </div>

                                                </div>

                                                <div className="Setting-Button-Container-Password-Mb">
                                                    <Button htmlType="submit" loading={updatingPassword} className="Setting-Save-Button-Password-Mb">
                                                        <LockFilled className="The-Icon-Button-Setting-Mb" />
                                                        UPDATE PASSWORD
                                                    </Button>
                                                </div>
                                            </Form.Item>

                                        </Form>
                                    </div>


                                    {/* APPEARANCE */}
                                    <div>
                                        <div className="Theme-Setting-Card-Mb">
                                            <div className="Setting-Form-Header-Mb">
                                                {theme === "dark" ? <MoonOutlined className="Setting-Icon-Header-Mb" /> : <BulbOutlined className="Setting-Icon-Header-Mb" />}
                                                <div>
                                                    <div className="Setting-Title-Header-Mb">APPEARANCE</div>
                                                    <div className="Setting-Desc-Header-Mb">CUSTOMIZE THEME PREFERENCE</div>
                                                </div>
                                            </div>

                                            <Divider className="Setting-Inner-Divider-Mb" />

                                            <div className="Theme-Setting-Content-Mb">
                                                <div>
                                                    <div className="Setting-Label-Mb" style={{ marginBottom: "2vw" }}>Theme Mode</div>
                                                    <div className="Theme-Setting-Desc-Mb">
                                                        Switch between Dark and Light mode for the entire application
                                                    </div>
                                                </div>
                                                <div className="Theme-Switch-Row-Mb">
                                                    <span className={theme === "dark" ? "Theme-Active-Text-Mb" : "Theme-Muted-Text-Mb"}>Dark</span>
                                                    <Switch
                                                        checked={theme === "light"}
                                                        onChange={(checked) => setTheme(checked ? "light" : "dark")}
                                                        style={{
                                                            backgroundColor: theme === "light" ? "var(--accent-primary)" : "var(--border-color)"
                                                        }}
                                                    />
                                                    <span className={theme === "light" ? "Theme-Active-Text-Mb" : "Theme-Muted-Text-Mb"}>Light</span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* PROFILE PICTURE MOBILE */}
                                    <div>
                                        <div className="Theme-Setting-Card-Mb">
                                            <div className="Setting-Form-Header-Mb">
                                                <CameraOutlined className="Setting-Icon-Header-Mb" />
                                                <div>
                                                    <div className="Setting-Title-Header-Mb">PROFILE PICTURE</div>
                                                    <div className="Setting-Desc-Header-Mb">CHANGE PROFILE PICTURE OPERATOR</div>
                                                </div>
                                            </div>

                                            <Divider className="Setting-Inner-Divider-Mb" />

                                            <div className="Theme-Setting-Content-Mb">
                                                <div className="Profile-Avatar-Wrap-Mb">
                                                    {profilePicture ? (
                                                        <img
                                                            src={`http://localhost:5000${profilePicture}`}
                                                            alt="Profile"
                                                            className="Profile-Avatar-Mb"
                                                        />
                                                    ) : (
                                                        <div className="Profile-Avatar-Default-Mb">
                                                            <UserAddOutlined className="Profile-Default-Icon-Mb" />
                                                        </div>
                                                    )}
                                                    <label className="Profile-Upload-Label-Mb">
                                                        <UploadOutlined />
                                                        <input
                                                            type="file"
                                                            accept="image/jpeg,image/png,image/webp,image/gif"
                                                            onChange={handleUploadProfile}
                                                            style={{ display: "none" }}
                                                        />
                                                        {uploadingProfile ? "Upload..." : "Upload Picture"}
                                                    </label>
                                                </div>
                                                <div className="Profile-Format-Text-Mb">
                                                    Format PNG, JPG, atau WebP (Maks. 2MB)
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* ALERT SYSTEM */}
                                    <div>
                                        <div className="Div-Box-Alert-Setting-Mb">
                                            <div className="Div-Top-Alert-Setting-Mb">
                                                <AlertOutlined className="Setting-Icon-Header-Mb" />
                                                <div>
                                                    <div className="Setting-Title-Header-Mb">ALERT SYSTEM</div>
                                                    <div className="Setting-Desc-Header-Mb">CASHIER TRANSACTION ALARM &amp; REMINDER CONFIGURATION</div>
                                                </div>

                                                <div className={alarmEnabled ? "Alert-Status-Setting-Mb" : "Alert-Status-Setting-Mb off"}>
                                                    STATUS:<br /><span>{alarmEnabled ? "ACTIVE" : "NON-ACTIVE"}</span>
                                                </div>
                                            </div>

                                            <Divider className="Setting-Inner-Divider-Mb" />

                                            <div className="Alert-Toggle-Row-Mb">
                                                <ClockCircleOutlined className="Alert-Toggle-Icon-Mb" />
                                                <div className="Alert-Toggle-Text-Mb">
                                                    <div className="Alert-Toggle-Title-Mb">ACTIVATE PERIODIC ALARM</div>
                                                    <div className="Alert-Toggle-Desc-Mb">Provides visual & audio reminders when the transaction time limit is reached</div>
                                                </div>
                                                <div className="Alert-Toggle-Right-Mb">
                                                    <span className={alarmEnabled ? "Alert-Toggle-Status-Mb" : "Alert-Toggle-Status-Mb off"}>
                                                        {alarmEnabled ? "ACTIVE" : "NON-ACTIVE"}
                                                    </span>
                                                    <Switch
                                                        checked={alarmEnabled}
                                                        onChange={(checked) => setAlarmEnabled(checked)}
                                                        style={{
                                                            backgroundColor: alarmEnabled ? "var(--accent-primary)" : "var(--border-color)"
                                                        }}
                                                    />
                                                </div>
                                            </div>

                                            <div className="Alert-Field-Label-Mb">ALERT TIME INTERVAL (MINUTES)</div>

                                            <Input
                                                className="Alert-Interval-Input-Mb"
                                                value={alertInterval}
                                                inputMode="numeric"
                                                onChange={(e) => setAlertInterval(e.target.value.replace(/[^0-9]/g, ""))}
                                                prefix={<ClockCircleOutlined className="Alert-Interval-Prefix-Mb" />}
                                                suffix={
                                                    <div className="Alert-Interval-Suffix-Mb">
                                                        <div>MINUTE</div>
                                                        <div>PERIODIC</div>
                                                    </div>
                                                }
                                            />

                                            <div className="Alert-Interval-Desc-Mb">An alert will sound at the POS terminal automatically, according to a specified minute-interval cycle.</div>

                                            <div className="Alert-Field-Label-Mb">QUICK SELECTION (MINUTE PRESETS):</div>

                                            <div className="Alert-Preset-Row-Mb">
                                                {[5, 15, 30, 60].map((minute) => (
                                                    <Button
                                                        key={minute}
                                                        onClick={() => setAlertInterval(String(minute))}
                                                        className={`Alert-Preset-Button-Mb ${alertInterval === String(minute) ? "active" : ""}`}
                                                    >
                                                        {minute} MNT
                                                    </Button>
                                                ))}
                                            </div>

                                            <div className="Alert-Footer-Mb">
                                                <div className="Alert-Footer-Left-Mb">
                                                    <SyncOutlined className="Alert-Sync-Icon-Mb" />
                                                    <span>AUTO-SYNC</span>
                                                </div>

                                                <Button className="Alert-Save-Button-Mb" onClick={handleSaveAlert}>
                                                    <CheckOutlined /> SAVE ALERT
                                                </Button>
                                            </div>
                                        </div>
                                    </div>

                                </div>








                            </div>

                        </div>

                    </section>







                </section>







            </section>







        </ConfigProvider>
    );
}