"use client"


import { Sora } from 'next/font/google';
import { Button, Form, Input, message } from "antd";
import Link from 'next/link';
import { FormOutlined, UserOutlined, MailOutlined, LockOutlined,ArrowRightOutlined } from "@ant-design/icons";
import { useRouter } from 'next/navigation';
import { useState } from 'react';

const sora = Sora({
  subsets: ['latin'],
  weight: ['100', '200', '300', '400', '500', '600', '700', '800'],
  variable: '--font-sora',
});


export default function Register() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const onFinish = async (values: any) => {
    setLoading(true);
    try {
      const response = await fetch('http://localhost:5000/api/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          username: values.name,
          email: values.email,
          password: values.password,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        message.success('Registrasi berhasil! Silakan login');
        router.push('/Login');
      } else {
        message.error(data.message || 'Registrasi gagal');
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
                  <FormOutlined className='Icon-Form' />
                  <div className='Div-text-Form-reg'>
                    <div className='Slate-text-top-Form'>SlatePOS</div>
                    <div className='The-Text-Reg'>Add New Account</div>
                  </div>
                </div>


                <div>

                  <Form.Item
                    name="name"
                    rules={[{ required: true, message: "Please type the name" }]}
                  >
                    <div className='The-input-Div'>
                      <div className='the-label-input'>Username</div>
                      <Input className='The-Input' prefix={<UserOutlined />} placeholder='Example: kasir123' />
                    </div>



                  </Form.Item>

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
                      <Input className='The-Input' prefix={<LockOutlined />} type="password" placeholder='*******' />
                    </div>



                  </Form.Item>


                  <Button className='The-Button-Register' htmlType="submit" loading={loading}>
                    <div style={{display:"flex",gap:"1vw"}}>
                      <div>Register</div>
                      <ArrowRightOutlined />
                    </div>

                  </Button>
                </div>


                <Link className='The-Login-link' href="./Login">Already have account?</Link>

              </div>







            </Form>
          </div>




        </div>





      </div>
    </section>

  );
}
