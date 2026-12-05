import { AuthForm } from "../components/AuthForm";

export function meta() {
	return [{ title: "CleanGas · Register" }];
}

export default function RegisterPage() {
	return <AuthForm mode="register" />;
}
