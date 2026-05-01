# First create the folder structure:
# api/management/__init__.py
# api/management/commands/__init__.py
# api/management/commands/seed.py

from django.core.management.base import BaseCommand
from api.models import Service, User, PatientProfile


class Command(BaseCommand):
    help = 'Seed initial data'

    def handle(self, *args, **options):
        # Create services
        services = [
            {'name': 'cleaning', 'display_name': 'Dental Cleaning', 'duration_minutes': 60, 'price': 1000, 'description': 'Professional oral prophylaxis and cleaning.'},
            {'name': 'extraction', 'display_name': 'Tooth Extraction', 'duration_minutes': 60, 'price': 1000, 'description': 'Safe and gentle tooth extraction procedure.'},
            {'name': 'filling', 'display_name': 'Dental Filling', 'duration_minutes': 60, 'price': 1000, 'description': 'Composite or amalgam tooth filling.'},
            {'name': 'braces', 'display_name': 'Orthodontic Braces', 'duration_minutes': 180, 'price': 50000, 'description': 'Full orthodontic braces treatment.'},
        ]
        for s in services:
            Service.objects.get_or_create(name=s['name'], defaults=s)
            self.stdout.write(f"Service created: {s['display_name']}")

        # Create superuser
        if not User.objects.filter(email='admin@barnabas.com').exists():
            admin = User.objects.create_superuser(
                email='admin@barnabas.com',
                password='Admin@1234',
                first_name='Barnabas',
                last_name='Admin',
            )
            PatientProfile.objects.create(user=admin)
            admin.is_profile_complete = True
            admin.save()
            self.stdout.write('Superuser created: admin@barnabas.com / Admin@1234')

        self.stdout.write(self.style.SUCCESS('Seeding complete!'))