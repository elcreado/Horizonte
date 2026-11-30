from django.contrib.auth import get_user_model
from django.test import TestCase
from rest_framework.test import APIClient

from apps.accounts.models import Company, CompanyMember


class ProductTests(TestCase):
    def setUp(self):
        self.user = get_user_model().objects.create_user("vendedora")
        self.company = Company.objects.create(name="Tienda", nit="A")
        self.member = CompanyMember.objects.create(
            company=self.company, user=self.user, role="owner"
        )
        self.client = APIClient()
        self.client.force_authenticate(self.user)
        self.url = f"/api/companies/{self.company.pk}/products/"
        self.item = {"name": "Café", "price": "12.50", "cost": "7.25", "quantity": 3}

    def test_decimal_totals_replacement_loss_and_zero(self):
        self.assertEqual(self.client.get(self.url).data["profit"], "0.00")
        result = self.client.post(self.url, self.item, format="json")
        self.assertEqual(result.status_code, 201)
        row = result.data["products"][0]
        self.assertEqual(row["profit"], "15.75")
        self.client.post(
            self.url, dict(self.item, name="Pan", cost="14", quantity=2), format="json"
        )
        update = self.url + f"{row['id']}/"
        for _ in range(2):
            result = self.client.patch(update, {"quantity": 4}, format="json")
            self.assertEqual(result.status_code, 200)
        saved = self.client.get(self.url).data
        self.assertEqual(
            (saved["revenue"], saved["costs"], saved["profit"]), ("75.00", "57.00", "18.00")
        )
        self.assertEqual(
            self.client.patch(update, {"quantity": 0}, format="json").data["profit"], "-3.00"
        )

    def test_validation_and_access(self):
        row = self.client.post(self.url, self.item, format="json").data["products"][0]
        update = self.url + f"{row['id']}/"
        for field, value in (
            ("quantity", -1),
            ("quantity", "1.3"),
            ("cost", "-1"),
            ("price", "0.001"),
        ):
            self.assertEqual(
                self.client.post(
                    self.url, dict(self.item, **{field: value}), format="json"
                ).status_code,
                400,
            )
        self.assertEqual(self.client.post(self.url, self.item, format="json").status_code, 409)
        self.member.role = "viewer"
        self.member.save()
        self.assertFalse(self.client.get(self.url).data["can_edit"])
        self.assertEqual(self.client.patch(update, {"quantity": 9}, format="json").status_code, 403)
        self.assertEqual(self.client.post(self.url, self.item, format="json").status_code, 403)
        other = Company.objects.create(name="Otra", nit="B")
        other_url = f"/api/companies/{other.pk}/products/"
        self.assertEqual(self.client.get(other_url).status_code, 404)
        CompanyMember.objects.create(company=other, user=self.user, role="accountant")
        self.assertEqual(self.client.get(other_url).data["products"], [])
        self.assertEqual(
            self.client.patch(
                other_url + f"{row['id']}/", {"quantity": 9}, format="json"
            ).status_code,
            404,
        )
        self.client.force_authenticate(None)
        self.assertEqual(self.client.get(self.url).status_code, 403)
