import { AuthForm } from "../components/AuthForm";

export function meta() {
	return [{ title: "CleanGas · Sign in" }];
}

export default function LoginPage() {
	return <AuthForm mode="login" />;
}
