# import os
# from pathlib import Path
# from datetime import timedelta
# import dj_database_url

# # Build paths inside the project like this: BASE_DIR / 'subdir'.
# BASE_DIR = Path(__file__).resolve().parent.parent

# # SECURITY WARNING: keep the secret key used in production secret!
# SECRET_KEY = os.environ.get("DJANGO_SECRET_KEY", "django-insecure-=54a*z_b8c0@5nm8b^ox#)ssjz@g=&id=8f1&^32x1(8lpa0i2")

# # SECURITY WARNING: don't run with debug turned on in production!
# # Defaults to True for local development, but Vercel will set this to False
# DEBUG = os.environ.get("DJANGO_DEBUG", "True") == "True"

# # Allow Vercel domains and localhost
# ALLOWED_HOSTS = [".vercel.app", ".vercel-infra.com", "localhost", "127.0.0.1"]

# # Application definition
# INSTALLED_APPS = [
#     "django.contrib.admin",
#     "django.contrib.auth",
#     "django.contrib.contenttypes",
#     "django.contrib.sessions",
#     "django.contrib.messages",
#     "django.contrib.staticfiles",
#     "rest_framework",
#     "rest_framework_simplejwt",
#     "corsheaders",
#     "bookings",
# ]

# MIDDLEWARE = [
#     "corsheaders.middleware.CorsMiddleware",
#     "django.middleware.security.SecurityMiddleware",
#     "django.contrib.sessions.middleware.SessionMiddleware",
#     "django.middleware.common.CommonMiddleware",
#     "django.middleware.csrf.CsrfViewMiddleware",
#     "django.contrib.auth.middleware.AuthenticationMiddleware",
#     "django.contrib.messages.middleware.MessageMiddleware",
#     "django.middleware.clickjacking.XFrameOptionsMiddleware",
# ]

# ROOT_URLCONF = "config.urls"

# TEMPLATES = [
#     {
#         "BACKEND": "django.template.backends.django.DjangoTemplates",
#         "DIRS": [],
#         "APP_DIRS": True,
#         "OPTIONS": {
#             "context_processors": [
#                 "django.template.context_processors.debug",
#                 "django.template.context_processors.request",
#                 "django.contrib.auth.context_processors.auth",
#                 "django.contrib.messages.context_processors.messages",
#             ],
#         },
#     },
# ]

# WSGI_APPLICATION = "config.wsgi.application"

# # Database
# # Uses Neon PostgreSQL in production (via DATABASE_URL), falls back to SQLite locally
# DATABASES = {
#     "default": dj_database_url.config(
#         default=f"sqlite:///{BASE_DIR / 'db.sqlite3'}",
#         conn_max_age=600,
#         conn_health_checks=True,
#     )
# }

# # Password validation
# AUTH_PASSWORD_VALIDATORS = [
#     {"NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator"},
#     {"NAME": "django.contrib.auth.password_validation.MinimumLengthValidator"},
#     {"NAME": "django.contrib.auth.password_validation.CommonPasswordValidator"},
#     {"NAME": "django.contrib.auth.password_validation.NumericPasswordValidator"},
# ]

# # Internationalization
# LANGUAGE_CODE = "en-us"
# TIME_ZONE = "Africa/Johannesburg"
# USE_TZ = True
# USE_I18N = True

# # CORS Settings
# CORS_ALLOWED_ORIGINS = [
#     "http://localhost:3000",
#     "https://spotless-zeta.vercel.app", # Your live Vercel URL
# ]
# # Allows any Vercel preview deployment to access the API
# CORS_ALLOWED_ORIGIN_REGEXES = [
#     r"^https://.*\.vercel\.app$",
# ]

# # Static files (CSS, JavaScript, Images)
# STATIC_URL = "static/"
# STATIC_ROOT = BASE_DIR / "staticfiles"

# # REST Framework & JWT
# REST_FRAMEWORK = {
#     "DEFAULT_AUTHENTICATION_CLASSES": (
#         "rest_framework_simplejwt.authentication.JWTAuthentication",
#     ),
#     "DEFAULT_PERMISSION_CLASSES": ["rest_framework.permissions.AllowAny"],
# }

# SIMPLE_JWT = {
#     "ACCESS_TOKEN_LIFETIME": timedelta(days=1),
# }

# # Email (Prints to console in dev)
# EMAIL_BACKEND = "django.core.mail.backends.console.EmailBackend"

# # Default primary key field type
# DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

# # WORKING SETTINGS.PY BEFORE VERCEL DEPLOYMENT









import os
from pathlib import Path
from datetime import timedelta
from urllib.parse import parse_qs, unquote, urlparse
import dj_database_url 


# Build paths inside the project like this: BASE_DIR / 'subdir'.
BASE_DIR = Path(__file__).resolve().parent.parent

# SECURITY WARNING: keep the secret key used in production secret!
SECRET_KEY = os.environ.get("DJANGO_SECRET_KEY", "django-insecure-=54a*z_b8c0@5nm8b^ox#)ssjz@g=&id=8f1&^32x1(8lpa0i2")

# SECURITY WARNING: don't run with debug turned on in production!
# Defaults to True for local development, but Vercel will set this to False
# Off unless DJANGO_DEBUG=True is set (e.g. locally). Never on in production: it exposes code and settings on errors.
DEBUG = os.environ.get("DJANGO_DEBUG", "False") == "True"

# Allow Vercel domains and localhost
ALLOWED_HOSTS = [".vercel.app", ".vercel-infra.com", "localhost", "127.0.0.1"]

# Application definition
INSTALLED_APPS = [
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
    "rest_framework",
    "rest_framework_simplejwt",
    "corsheaders",
    "bookings",
]

MIDDLEWARE = [
    "corsheaders.middleware.CorsMiddleware",
    "django.middleware.security.SecurityMiddleware",
    "whitenoise.middleware.WhiteNoiseMiddleware", # <-- ADD THIS
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]

ROOT_URLCONF = "config.urls"

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.debug",
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ],
        },
    },
]

WSGI_APPLICATION = "config.wsgi.application"


# Database
# Uses PostgreSQL in production (via DATABASE_URL), falls back to SQLite locally.
DATABASE_URL = os.environ.get("DATABASE_URL")
if DATABASE_URL:
    database_url = urlparse(DATABASE_URL)
    if database_url.scheme in ("postgres", "postgresql"):
        database_options = {
            key: values[-1] for key, values in parse_qs(database_url.query).items()
        }
        # Neon requires SSL
        database_options['sslmode'] = 'require' 
        
        DATABASES = {
            "default": {
                "ENGINE": "django.db.backends.postgresql",
                "NAME": unquote(database_url.path.lstrip("/")),
                "USER": unquote(database_url.username or ""),
                "PASSWORD": unquote(database_url.password or ""),
                "HOST": database_url.hostname or "",
                "PORT": str(database_url.port or ""),
                "CONN_MAX_AGE": 600,
                "CONN_HEALTH_CHECKS": True,
                "OPTIONS": database_options,
            }
        }
    else:
        raise ValueError(f"Unsupported DATABASE_URL scheme: {database_url.scheme}")
else:
   DATABASES = {
    "default": dj_database_url.config(
        default=f"sqlite:///{BASE_DIR / 'db.sqlite3'}",
        conn_max_age=600,
        conn_health_checks=True,
    )
}

# Password validation
AUTH_PASSWORD_VALIDATORS = [
    {"NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator"},
    {"NAME": "django.contrib.auth.password_validation.MinimumLengthValidator"},
    {"NAME": "django.contrib.auth.password_validation.CommonPasswordValidator"},
    {"NAME": "django.contrib.auth.password_validation.NumericPasswordValidator"},
]

# Internationalization
LANGUAGE_CODE = "en-us"
TIME_ZONE = "Africa/Johannesburg"
USE_TZ = True
USE_I18N = True

# CORS Settings
CORS_ALLOWED_ORIGINS = [
    "http://localhost:3000",
    "https://spotless-zeta.vercel.app", 
]
CORS_ALLOWED_ORIGIN_REGEXES = [
    r"^https://.*\.vercel\.app$",
]
CORS_ALLOW_METHODS = [
    "DELETE",
    "GET",
    "OPTIONS",
    "PATCH",  # <-- Critical
    "POST",
    "PUT",
]

# Static files (CSS, JavaScript, Images)
STATIC_URL = "/static/"
STATIC_ROOT = BASE_DIR / "staticfiles"

# Compressed (gzip/brotli), cache-busting static files served by WhiteNoise.
# (Django 5.1+ ignores the old STATICFILES_STORAGE setting, so this must use STORAGES.)
STORAGES = {
    "default": {"BACKEND": "django.core.files.storage.FileSystemStorage"},
    "staticfiles": {"BACKEND": "whitenoise.storage.CompressedManifestStaticFilesStorage"},
}
# Don't turn a reference to a missing static file into a server error.
WHITENOISE_MANIFEST_STRICT = False


# REST Framework & JWT
REST_FRAMEWORK = {
    "DEFAULT_AUTHENTICATION_CLASSES": (
        "rest_framework_simplejwt.authentication.JWTAuthentication",
    ),
    "DEFAULT_PERMISSION_CLASSES": ["rest_framework.permissions.AllowAny"],
}

SIMPLE_JWT = {
    "ACCESS_TOKEN_LIFETIME": timedelta(days=1),
    # The frontend renews the access token with this, so users stay logged in for 30 days.
    "REFRESH_TOKEN_LIFETIME": timedelta(days=30),
}

# Email is sent from the business Gmail account over SMTP.
# EMAIL_HOST_PASSWORD must be a Gmail *App Password* (Google Account > Security >
# 2-Step Verification > App passwords), not the normal Gmail password.
EMAIL_BACKEND = "django.core.mail.backends.smtp.EmailBackend"
EMAIL_HOST = "smtp.gmail.com"
EMAIL_PORT = 587
EMAIL_USE_TLS = True
EMAIL_HOST_USER = os.environ.get("EMAIL_HOST_USER", "spotlessridescpt@gmail.com")
EMAIL_HOST_PASSWORD = os.environ.get("EMAIL_HOST_PASSWORD", "")
EMAIL_TIMEOUT = 10  # seconds; don't hold up a booking if Gmail is slow

# This is the "From" address your clients will see
DEFAULT_FROM_EMAIL = f"Spotless <{EMAIL_HOST_USER}>"

# Where new, rescheduled and cancelled booking alerts are sent (see bookings/notifications.py).
BOOKING_NOTIFICATION_EMAIL = os.environ.get("BOOKING_NOTIFICATION_EMAIL", "spotlessridescpt@gmail.com")
# Used for the admin link in those alerts.
SITE_URL = os.environ.get("SITE_URL", "https://spotless-zeta.vercel.app")

# Forgot-password links expire after 1 hour.
PASSWORD_RESET_TIMEOUT = 60 * 60 

# Default primary key field type
DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

# Twilio SMS Settings
TWILIO_ACCOUNT_SID = os.environ.get("TWILIO_ACCOUNT_SID")
TWILIO_AUTH_TOKEN = os.environ.get("TWILIO_AUTH_TOKEN")
TWILIO_PHONE_NUMBER = os.environ.get("TWILIO_PHONE_NUMBER")

# Send app logs (e.g. email sent / failed) to the console so they show in Vercel's logs.
LOGGING = {
    "version": 1,
    "disable_existing_loggers": False,
    "handlers": {"console": {"class": "logging.StreamHandler"}},
    "loggers": {
        "bookings": {"handlers": ["console"], "level": "INFO", "propagate": False},
    },
}
