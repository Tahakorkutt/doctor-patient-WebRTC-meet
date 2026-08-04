import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const patientPublicRoutes = ['/sign-in', '/sign-up'];
const doctorPublicRoutes = ['/doctor/sign-in', '/doctor/sign-up'];
const adminPublicRoutes = ['/admin/sign-in'];

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get('yoom_token')?.value;
  const role = request.cookies.get('yoom_role')?.value;
  const selectedDoctorId = request.cookies.get('yoom_doctor_id')?.value;

  const isPatientPublic = patientPublicRoutes.some((route) =>
    pathname.startsWith(route),
  );
  const isDoctorPublic = doctorPublicRoutes.some((route) =>
    pathname.startsWith(route),
  );
  const isAdminPublic = adminPublicRoutes.some((route) =>
    pathname.startsWith(route),
  );
  const isPublicRoute = isPatientPublic || isDoctorPublic || isAdminPublic;
  const isDoctorArea =
    (pathname === '/doctor' || pathname.startsWith('/doctor/')) &&
    !isDoctorPublic;
  const isAdminArea =
    (pathname === '/admin' || pathname.startsWith('/admin/')) &&
    !isAdminPublic;
  const isMeetingRoute = pathname.startsWith('/meeting');
  const isSelectDoctorRoute = pathname.startsWith('/select-doctor');

  if (!token && !isPublicRoute) {
    if (pathname === '/admin' || pathname.startsWith('/admin/')) {
      return NextResponse.redirect(new URL('/admin/sign-in', request.url));
    }

    if (pathname === '/doctor' || pathname.startsWith('/doctor/')) {
      return NextResponse.redirect(new URL('/doctor/sign-in', request.url));
    }

    return NextResponse.redirect(new URL('/sign-in', request.url));
  }

  if (token && role === 'admin' && !isAdminArea && !isAdminPublic) {
    return NextResponse.redirect(new URL('/admin', request.url));
  }

  if (token && role === 'doctor' && isSelectDoctorRoute) {
    return NextResponse.redirect(new URL('/doctor', request.url));
  }

  if (token && role === 'patient' && (isDoctorArea || isAdminArea)) {
    return NextResponse.redirect(new URL('/', request.url));
  }

  if (token && role === 'doctor' && isAdminArea) {
    return NextResponse.redirect(new URL('/doctor', request.url));
  }

  if (
    token &&
    role === 'doctor' &&
    !isDoctorArea &&
    !isMeetingRoute &&
    !isPublicRoute &&
    !isSelectDoctorRoute
  ) {
    return NextResponse.redirect(new URL('/doctor', request.url));
  }

  if (
    token &&
    role === 'patient' &&
    !selectedDoctorId &&
    !isSelectDoctorRoute &&
    !isMeetingRoute &&
    !isPatientPublic
  ) {
    return NextResponse.redirect(new URL('/select-doctor', request.url));
  }

  if (token && isPublicRoute) {
    const isSignUpRoute =
      pathname.startsWith('/doctor/sign-up') || pathname.startsWith('/sign-up');

    if (isAdminPublic && role === 'admin') {
      return NextResponse.redirect(new URL('/admin', request.url));
    }

    if (isDoctorPublic && role === 'doctor' && !isSignUpRoute) {
      return NextResponse.redirect(new URL('/doctor', request.url));
    }

    if (isPatientPublic && role === 'patient' && !isSignUpRoute) {
      const destination = selectedDoctorId ? '/' : '/select-doctor';
      return NextResponse.redirect(new URL(destination, request.url));
    }
  }

  if (token && isAdminArea && role !== 'admin') {
    if (role === 'doctor') {
      return NextResponse.redirect(new URL('/doctor', request.url));
    }

    return NextResponse.redirect(new URL('/', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico|icons|images|img).*)'],
};
