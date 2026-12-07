"use client";

import { useState } from "react";
import { App, Form, Input, Modal, Select } from "antd";
import { inviteStaff } from "@/services/admin";
import { applyServerErrors } from "@/components/shared/auth/serverErrors";

/** "+ Invite staff member": the person gets an email to set a password, then sets up 2FA. */
export default function InviteModal({ open, roles, onClose, onInvited }) {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    const values = await form.validateFields();
    setBusy(true);
    try {
      await inviteStaff(values);
      message.success(`Invitation sent to ${values.email}`);
      form.resetFields();
      onInvited();
      onClose();
    } catch (e) {
      const text = applyServerErrors(form, e);
      if (text) message.error(text);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} title="Invite staff member" okText="Send invitation" confirmLoading={busy} onOk={submit} onCancel={onClose} destroyOnHidden>
      <Form form={form} layout="vertical" requiredMark={false} initialValues={{ adminRole: "support" }}>
        <Form.Item label="Full name" name="name" rules={[{ required: true, whitespace: true, message: "Enter a name" }]}>
          <Input placeholder="Andrea De Luca" autoFocus />
        </Form.Item>
        <Form.Item label="Work email" name="email" rules={[{ required: true, message: "Enter an email" }, { type: "email", message: "Enter a valid email" }]}>
          <Input placeholder="name@clinicyza.com" />
        </Form.Item>
        <Form.Item label="Role" name="adminRole" rules={[{ required: true }]} extra="You can change permissions for each role in the matrix.">
          <Select options={roles.map((r) => ({ value: r.key, label: r.name }))} />
        </Form.Item>
      </Form>
    </Modal>
  );
}
