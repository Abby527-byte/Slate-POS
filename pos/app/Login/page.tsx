"use client"


import { Sora } from 'next/font/google';
import { Button, Form, Input, message } from "antd";
import Link from 'next/link';
import { LoginOutlined, MailOutlined, LockOutlined, ArrowRightOutlined } from "@ant-design/icons";
import { useRouter } from 'next/navigation';
import { useState } from 'react';

const sora = Sora({
  subsets: ['latin'],
  weight: ['100', '200', '300', '400', '500', '600', '700', '800'],
  variable: '--font-sora',
});


export default function Login() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const onFinish = async (values: { email: string; password: string }) => {
    setLoading(true);
    try {
      const response = await fetch('http://localhost:5000/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: values.email,
          password: values.password,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(data.user));
        window.dispatchEvent(new Event('auth-change'));
        message.success('Login berhasil!');
        router.push('/Dashboard');
      } else {
        message.error(data.message || 'Login gagal');
      }
    } catch (error) {
      console.error('Error:', error);
      message.error('Terjadi kesalahan koneksi ke server');
    } finally {
      setLoading(false);
    }
  };

  return (


    <section className={sora.variable}>

      <div className='Header-registe-Section'>
        <div className='left-text-Div-header-register'>

          <div className='The-Border-Cirlce'>
            <div className='Header-Circle'></div>
          </div>

          <div className='The-header-text-register'>Slate <span className='Pos-green-text'>POS</span></div>
        </div>


        <div className='Right-text-Div-header-register'>
          <div className='The-Border-Cirlce2'></div>
          <div className='header-Sistem-Online-Reg'>Sistem Online</div>
        </div>
      </div>



      <div className='Section-Register'>

        <div className='Register-Container'>


          <div className='The-gradient-background'></div>



          <div>
            <Form className='The-register-Form' onFinish={onFinish}>

              <div className='All-Div-reg-Form'>

                <div className='The-top-Form-Reg'>
                  <LoginOutlined className='Icon-Form' />
                  <div className='Div-text-Form-reg'>
                    <div className='Slate-text-top-Form'>SlatePOS</div>
                    <div className='The-Text-Reg'>Login to Your Account</div>
                  </div>
                </div>


                <div>

                  <Form.Item
                    name="email"
                    rules={[{ required: true, message: "Please type the email" }]}
                  >
                    <div className='The-input-Div'>
                      <div className='the-label-input'>Email</div>
                      <Input className='The-Input' prefix={<MailOutlined />} type="email" placeholder='Example: abby@gmail.com' />
                    </div>
                  </Form.Item>


                  <Form.Item
                    name="password"
                    rules={[{ required: true, message: "Please type the password" }]}
                  >
                    <div className='The-input-Div'>
                      <div className='the-label-input'>Password</div>
                      <Input.Password className='The-Input' prefix={<LockOutlined />} placeholder='*******' />
                    </div>
                  </Form.Item>


                  <Button className='The-Button-Register' htmlType="submit" loading={loading}>
                    <div style={{display:"flex",gap:"1vw"}}>
                      <div>Login</div>
                      <ArrowRightOutlined />
                    </div>

                  </Button>
                </div>


                <Link className='The-Login-link' href="/">Don&apos;t have account? Register</Link>

              </div>

            </Form>
          </div>




        </div>




      </div>
    </section>

  );
}
